import type { Href } from 'expo-router';

import { ToolCards, type ToolLink } from '@/components/article-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { CompareShelf } from '@/components/compare-shelf';
import { HomeSlider, type Slide } from '@/components/home-feed';
import { BrandTile } from '@/components/hotel-brand-tile';
import { HotelDealCard } from '@/components/hotel-deal-card';
import { HotelTabs } from '@/components/hotel-tabs';
import { LearnTiles } from '@/components/learn-tiles';
import { NewsTiles } from '@/components/news-ui';
import { Shelf } from '@/components/shelf';
import { Grid, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useKnownCities } from '@/hooks/use-cities';
import { CARD_GUIDES, cardGuideHref, cardName } from '@/lib/card-guides';
import { CARD_OFFERS, currentOffer, shortDate } from '@/lib/card-offers';
import { isDream, SAMPLE_HOTEL_DEALS } from '@/lib/deals';
import { cityKeyOf } from '@/lib/discover';
import { hotelBrands } from '@/lib/hotel-brands';
import { NEWS } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';
import { learnCover, LEARN } from '@/lib/rewards-learn';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { CARDS } from '@/lib/wallet';

/**
 * Explore → Hotels → Home, the page Hotels opens on: a slider (hotels we like, a hotel card offer, how
 * hotel points work), then more hotels, hotel card offers, the big hotel groups, hotel news, points
 * how-tos for hotels and a door to every Hotels tab.
 *
 * One photo, one place: whatever the slider shows is left out of the rows below it.
 */

// Used nowhere else on the site.
const LOBBY = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Fireplace_in_the_lobby._Hotel_Brosundet._Alesund._Norway.jpg/1280px-Fireplace_in_the_lobby._Hotel_Brosundet._Alesund._Norway.jpg';

const DOORS: ToolLink[] = [
  { href: '/hotels/browse', icon: 'bed', title: 'Hotels we like', note: 'Our picks, with your status on the chains you belong to.' },
  { href: '/hotels/search', icon: 'search', title: 'Search hotels', note: 'Every hotel in a place, with prices for your dates.' },
  { href: '/hotels/points', icon: 'gift', title: 'Hotels on points', note: 'Free nights where your points go furthest.' },
  { href: '/hotels/brands', icon: 'tag', title: 'Hotel brands', note: 'Every group, its brands and its program.' },
  { href: '/rewards/hotels', icon: 'wallet', title: 'Hotel programs', note: 'Free-night rules, status and what points are worth.' },
  { href: '/rewards/cards', icon: 'banknote', title: 'Hotel credit cards', note: 'Free nights and status from a card.' },
];

const SLIDE_LEARN = 'hotel-points';
const MORE_LEARN = ['status-match', 'expiry-pooling', 'buying-points'];
const GROUPS = ['marriott', 'hilton', 'hyatt', 'ihg', 'accor', 'wyndham'];
const HOTEL_NEWS = /hotel|hyatt|hilton|marriott|ihg|accor|wyndham/i;

export default function HotelsHomeScreen() {
  usePageMeta({ title: 'Hotels: picks, offers and hotel points', description: 'Hotels we like, hotel credit card offers, the big hotel groups and how to get free nights with points.' });
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  const dreams = user?.dreamDestinations ?? [];
  const hotels = [...SAMPLE_HOTEL_DEALS].sort((a, b) => Number(isDream(dreams, b.city, b.country)) - Number(isDream(dreams, a.city, a.country)));
  // Slider: two hotels in different cities (each slide shows its city's photo, so no city twice).
  const picked = hotels.filter((d, i) => hotels.findIndex((o) => o.city === d.city) === i).slice(0, 2);
  const rest = hotels.filter((d) => !picked.includes(d));
  const cityKeys = useKnownCities(hotels.map((d) => cityKeyOf(d.city) ?? ''));

  const offers = CARD_GUIDES.filter((g) => g.kind === 'hotel' && currentOffer(g.id)).sort((a, b) => (CARD_OFFERS[a.id]?.ends ?? '9999').localeCompare(CARD_OFFERS[b.id]?.ends ?? '9999'));
  const lead = offers[0];
  const leadOffer = lead ? currentOffer(lead.id) : null;
  const leadCard = lead ? CARDS.find((c) => c.id === lead.id) : undefined;
  const points = LEARN.find((g) => g.id === SLIDE_LEARN);
  const more = MORE_LEARN.map((id) => LEARN.find((g) => g.id === id)).filter((g) => !!g);
  const groups = GROUPS.map((id) => hotelBrands().find((b) => b.id === id)).filter((b) => !!b);
  const news = NEWS.filter((n) => HOTEL_NEWS.test(`${n.title} ${n.summary}`));

  const slides: Slide[] = [
    ...picked.map(
      (d): Slide => ({
        key: `hotel-${d.id}`,
        kicker: `Hotel we like · ${d.city}`,
        title: d.name,
        sub: d.note ?? `A stay we like in ${d.city}, ${d.country}.`,
        cta: 'See hotels we like',
        href: '/hotels/browse',
        city: `${d.city}, ${d.country}`,
      }),
    ),
    ...(lead && leadOffer
      ? [
          {
            key: `offer-${lead.id}`,
            kicker: `Hotel card offer${leadOffer.ends ? ` · ends ${shortDate(leadOffer.ends)}` : ''}`,
            title: `${leadCard ? cardName(leadCard) : lead.id}: ${leadOffer.upTo ? 'up to ' : ''}${leadOffer.bonus}`,
            sub: `${leadOffer.spend[0].toUpperCase()}${leadOffer.spend.slice(1)}.`,
            cta: 'Read the card guide',
            href: cardGuideHref(lead.id) as Href,
            photo: LOBBY,
          },
        ]
      : []),
    ...(points ? [{ key: `learn-${points.id}`, kicker: 'Hotel points', title: points.title, sub: points.blurb, cta: 'Read the how-to', href: `/rewards/learn/${points.id}` as Href, photo: learnCover(points, 1280) }] : []),
  ];

  return (
    <Screen>
      <HotelTabs active="home" intro="Hotels we like, hotel card offers and how to get free nights with points." />

      <HomeSlider slides={slides} />

      {rest.length ? (
        <Shelf title="More hotels we like" hint="Your status shows on the chains you belong to" more={{ href: '/hotels/browse', label: 'View all' }}>
          {rest.slice(0, 12).map((d) => (
            <HotelDealCard key={d.id} deal={d} wallet={wallet} dream={isDream(dreams, d.city, d.country)} hasCityPage={cityKeys.has(cityKeyOf(d.city) ?? '')} />
          ))}
        </Shelf>
      ) : null}

      {offers.length ? (
        <CitySection title="Hotel card offers" note="Welcome offers on hotel credit cards. Deadlines first, each with the day we checked it." more={{ href: '/rewards/cards', label: 'View all' }}>
          <CardGuideTiles guides={offers.slice(0, 6)} offers />
        </CitySection>
      ) : null}

      <CitySection title="The big hotel groups" note="Each group’s brands, its points program and your status in it." more={{ href: '/hotels/brands', label: 'View all' }}>
        <Grid minWidth={260} max={3} rowGap={Spacing.three}>
          {groups.map((b) => (
            <BrandTile key={b.id} b={b} />
          ))}
        </Grid>
      </CitySection>

      <CompareShelf topic="hotels" title="Compare hotel programs" hint="Elite perks, free nights, resort fees and booking sites, side by side" />

      {news.length ? (
        <CitySection title="Hotel news" note="Program changes and new partners." more={{ href: '/resources/news', label: 'All travel news' }}>
          <NewsTiles posts={news} max={3} />
        </CitySection>
      ) : null}

      {more.length ? (
        <CitySection title="Get more from hotel points" more={{ href: '/rewards/learn', label: 'All points how-tos' }}>
          <LearnTiles guides={more} />
        </CitySection>
      ) : null}

      <CitySection title="Explore hotels" note="Every Hotels tab, in one place.">
        <ToolCards items={DOORS} max={3} />
      </CitySection>
    </Screen>
  );
}
