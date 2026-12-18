import { useState } from 'react';

import { NewsTiles } from '@/components/news-ui';
import { CitySection } from '@/components/city-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { Chip, ChipRow, Screen } from '@/components/ui';
import { NEWS, NEWS_TAGS, type NewsTag } from '@/lib/news-data';
import { usePageMeta } from '@/lib/page-meta';

/** Discover → Resources → News: dated travel news, newest first, with topic chips. */
export default function ResourcesNews() {
  const [tag, setTag] = useState<NewsTag | null>(null);
  usePageMeta({ title: 'Travel news', description: 'Rule changes, airline news and points moves that affect travellers, with sources and what to do about them.' });
  const news = tag ? NEWS.filter((n) => n.tags.includes(tag)) : NEWS;
  return (
    <Screen>
      <ResourcesTabs active="news" intro="What changed for travellers, with sources and what to do about it." />
      <CitySection title="Travel news" note="What changed for travellers, with sources and what to do about it.">
        <ChipRow>
          <Chip label="All topics" selected={!tag} onPress={() => setTag(null)} />
          {(Object.keys(NEWS_TAGS) as NewsTag[]).map((t) => (
            <Chip key={t} label={NEWS_TAGS[t]} selected={tag === t} onPress={() => setTag(t)} />
          ))}
        </ChipRow>
        <NewsTiles posts={news} />
      </CitySection>
    </Screen>
  );
}
