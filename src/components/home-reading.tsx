import { BonusCard } from '@/components/bonus-card';
import { HowtoCard, NewsCard } from '@/components/reading-cards';
import { Shelf } from '@/components/shelf';
import { NEWS } from '@/lib/news-data';
import { shuffled } from '@/lib/seeded-shuffle';
import { liveBonuses } from '@/lib/transfer-bonuses';
import { TRAVEL_HOWTOS } from '@/lib/travel-howtos';

/**
 * Home's reading rows: travel how-tos, travel news and points bonuses. Their own file so Home can load them
 * (and all the article data behind them) just after the top of the page is on screen.
 */
export function HomeReading({ seed, max }: { seed: number; max: number }) {
  const howtos = shuffled(TRAVEL_HOWTOS, seed + 0.99).slice(0, max);
  const bonuses = liveBonuses();
  return (
    <>
      <Shelf title="Travel how-tos" hint="Insurance, passports, bag fees, money abroad and more" more={{ href: '/resources', label: 'View all' }}>
        {howtos.map((h) => (
          <HowtoCard key={h.id} howto={h} />
        ))}
      </Shelf>

      <Shelf title="Travel news" hint="Rule changes, airline news and points moves, with sources" more={{ href: '/resources/news', label: 'View all' }}>
        {NEWS.slice(0, 6).map((n) => (
          <NewsCard key={n.id} post={n} />
        ))}
      </Shelf>

      {bonuses.length > 0 && (
        <Shelf title="Points bonuses right now" hint="Extra points for moving card points to an airline or hotel" more={{ href: '/rewards', label: 'Rewards' }}>
          {bonuses.map((b) => (
            <BonusCard key={`${b.from}-${b.to}`} b={b} />
          ))}
        </Shelf>
      )}
    </>
  );
}
