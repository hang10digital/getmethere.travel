import type { Href } from 'expo-router';

import { HowtoCard } from '@/components/reading-cards';
import { Shelf } from '@/components/shelf';
import { comparesIn, COMPARE_TOPICS, type CompareTopic } from '@/lib/travel-howtos';

/**
 * A row of one Compare topic's comparisons, for other tabs (Flights, Hotels, Rewards → Cards, Lounges):
 * the comparisons live once on Resources → Compare and are linked from here, never copied.
 */
export function CompareShelf({ topic, title, hint, skip = [] }: { topic: CompareTopic; title?: string; hint?: string; skip?: string[] }) {
  const t = COMPARE_TOPICS.find((x) => x.id === topic)!;
  const items = comparesIn(topic).filter((h) => !skip.includes(h.id));
  if (!items.length) return null;
  return (
    <Shelf title={title ?? `Compare ${t.title.toLowerCase()}`} hint={hint ?? t.note} more={{ href: `/resources/compare?topic=${topic}` as Href, label: 'View all' }}>
      {items.map((h) => (
        <HowtoCard key={h.id} howto={h} />
      ))}
    </Shelf>
  );
}
