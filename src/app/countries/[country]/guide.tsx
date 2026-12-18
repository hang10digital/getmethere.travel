import { Link, useLocalSearchParams, type Href, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { AdminEditButton, useAdmin } from '@/components/admin-edit';
import { ArticleColumns, Rich, type ArticleSection, type GlanceFact } from '@/components/article-ui';
import { GuideEditor, guideMeta } from '@/components/guide-ui';
import { HeroTop, heroUp } from '@/components/hero-top';
import { type LineIconName } from '@/components/line-icon';
import { PhotoCredit } from '@/components/photo-credit';
import { CardGrid, CityCard, cityHref, Photo } from '@/components/place-card';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CityHit } from '@/lib/api';
import { flag } from '@/lib/countries';
import { countryCover } from '@/lib/country-cover';
import { countryFromParam, countryGuideKey, countryHref, useCountry } from '@/lib/country-pages';
import { slug } from '@/lib/discover';
import { parseGuide, plainText, useGuide, type GuideSection, type Span } from '@/lib/guides';
import { usePageTitle } from '@/lib/nav-trail';
import { articleLd, isoDay, usePageMeta } from '@/lib/page-meta';

/**
 * A country's long-form guide (/countries/<slug>/guide): regions, routes, seasons and how to get around,
 * with every city it names linked to that city's page and shown as a card under the section.
 */
export default function CountryGuideScreen() {
  const { country: raw } = useLocalSearchParams<{ country: string }>();
  const c = countryFromParam(raw);
  if (!c) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know that country.</ThemedText>
      </Screen>
    );
  }
  return <CountryGuide code={c.code} />;
}

function CountryGuide({ code }: { code: string }) {
  const theme = useTheme();
  const admin = useAdmin();
  const { entry } = useCountry(code);
  const name = entry?.name ?? code;
  const cover = countryCover(code);
  const guide = useGuide(countryGuideKey(code), name, { includeHidden: admin });
  const [editing, setEditing] = useState(false);
  usePageTitle(guide?.title ?? name);
  const pathname = usePathname();
  usePageMeta(guide ? { title: guide.title, description: guide.dek, image: cover?.url, jsonLd: articleLd({ title: guide.title, description: `${guide.dek} ${plainText(guide.body).slice(0, 200)}`, image: cover?.url, path: pathname, updated: isoDay(guide.updated) }) } : null);

  // A mention names a city when travellers have a page for it (by name or slug).
  const cities = entry?.cities ?? [];
  const cityNamed = (mention: string): CityHit | undefined => {
    const m = slug(mention);
    return cities.find((x) => slug(x.name) === m || slug(x.key) === m);
  };

  const all = guide ? parseGuide(guide.body) : [];
  const glanceSection = all.find((s) => /^at a glance/i.test(s.heading));
  const shown = new Set<string>();
  const sections: ArticleSection[] = all
    .filter((s) => s !== glanceSection)
    .map((s) => {
      const named = s.mentions.map(cityNamed).filter((x): x is CityHit => !!x && !shown.has(x.key));
      named.forEach((x) => shown.add(x.key));
      return {
        id: s.id || 'intro',
        heading: s.heading,
        body: (
          <View style={{ gap: Spacing.three }}>
            {s.blocks.map((b, i) =>
              b.kind === 'li' ? (
                <View key={i} style={styles.li}>
                  <ThemedText style={styles.body}>•</ThemedText>
                  <View style={{ flex: 1 }}>
                    <Rich text={toRich(b.spans, cityNamed)} style={styles.body} />
                  </View>
                </View>
              ) : (
                <Rich key={i} text={toRich(b.spans, cityNamed)} style={styles.body} />
              ),
            )}
            {named.length ? (
              <CardGrid wide={3}>
                {named.slice(0, 3).map((x) => (
                  <CityCard key={x.key} city={x} />
                ))}
              </CardGrid>
            ) : null}
          </View>
        ),
      };
    });

  return (
    <Screen>
      <View style={heroUp}>
        {cover ? (
          <Photo id={`country:${code}`} url={cover.url} icon="🌍" height={340} alt={name} hero />
        ) : (
          <View style={[styles.flagBand, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.bigFlag}>{flag(code)}</ThemedText>
          </View>
        )}
        <HeroTop links={[{ label: `← ${name}`, href: countryHref(code) }]}>
          <AdminEditButton label={guide ? 'Edit guide' : 'Write guide'} onPress={() => setEditing(true)} />
        </HeroTop>
        {cover ? (
          <View style={styles.heroText}>
            <ThemedText {...heading(1)} style={styles.heroTitle} numberOfLines={2}>
              {name}
            </ThemedText>
          </View>
        ) : null}
        {cover ? <PhotoCredit credit={cover.credit} link={cover.link} /> : null}
      </View>
      {!cover ? <ThemedText {...heading(1)} style={[styles.heroTitle, { color: theme.text }]}>{name}</ThemedText> : null}
      <View style={styles.facts}>
        <ThemedText type="small" themeColor="textSecondary">
          Country guide{entry?.continent ? ` · ${entry.continent}` : ''}
          {guide ? ` · ${guideMeta(guide)}` : ''}
        </ThemedText>
      </View>

      {guide?.hidden ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          Hidden: only admins see this guide.
        </ThemedText>
      ) : null}

      {guide ? (
        <>
          <ArticleColumns
            intro={<ThemedText style={styles.dek}>{guide.dek}</ThemedText>}
            glance={glanceFacts(glanceSection)}
            sections={sections}
            end={
              <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.three }}>
                We check these guides against official sources, but things change. Entry rules, the travel advisory and holidays are live on the{' '}
                <Link href={countryHref(code)}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    {name} page
                  </ThemedText>
                </Link>
                . Spotted something out of date?{' '}
                <Link href="/support/contact">
                  <ThemedText type="small" style={{ color: Accent }}>
                    Tell us
                  </ThemedText>
                </Link>
              </ThemedText>
            }
          />
          <View style={[styles.endCard, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="subtitle">Going to {name}?</ThemedText>
            <Link href={`/trips/new?to=${encodeURIComponent(name)}` as Href}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Start a trip to {name} →
              </ThemedText>
            </Link>
            <Link href={countryHref(code)}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Cities, entry rules and trips for {name} →
              </ThemedText>
            </Link>
          </View>
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          We haven&apos;t written a guide to {name} yet.{' '}
          <Link href={countryHref(code)}>
            <ThemedText style={{ color: Accent }}>See its cities and what you need before you go</ThemedText>
          </Link>
        </ThemedText>
      )}

      {editing ? <GuideEditor guideKey={countryGuideKey(code)} name={name} onClose={() => setEditing(false)} /> : null}
    </Screen>
  );
}

/** A guide line as Rich text: **bold**, and [[City]] as a link to the city's page when we have one. */
function toRich(spans: Span[], cityNamed: (m: string) => CityHit | undefined): string {
  return spans
    .map((s) => {
      const city = s.mention ? cityNamed(s.mention) : undefined;
      if (city) return `[${s.text}](${cityHref(city)})`;
      return s.bold ? `**${s.text}**` : s.text;
    })
    .join('');
}

/** "- **Best time**: Mar–May" lines from "## At a glance", each with a quiet icon from its label. */
function glanceFacts(section: GuideSection | undefined): GlanceFact[] {
  const out: GlanceFact[] = [];
  for (const b of section?.blocks ?? []) {
    const [first, ...rest] = b.spans;
    if (!first?.bold) continue;
    const label = first.text.replace(/:\s*$/, '');
    const value = rest.map((x) => x.text).join('').replace(/^\s*:\s*/, '').trim();
    if (value) out.push({ icon: iconFor(label), label, value });
  }
  return out;
}

function iconFor(label: string): LineIconName {
  if (/best|when|season/i.test(label)) return 'sun';
  if (/fly|air/i.test(label)) return 'plane';
  if (/around|train|transport|drive/i.test(label)) return 'train';
  if (/money|tip|cash|cost/i.test(label)) return 'banknote';
  if (/language|speak/i.test(label)) return 'chat';
  if (/time|long|days|weeks/i.test(label)) return 'calendar';
  if (/base|stay|start/i.test(label)) return 'bed';
  return 'info';
}

const styles = StyleSheet.create({
  endCard: { borderRadius: 16, padding: Spacing.four, gap: Spacing.two, marginTop: Spacing.four },
  heroText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, paddingBottom: Spacing.three, gap: 2 },
  heroTitle: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', ...onPhotoText },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.two, marginTop: -Spacing.two },
  flagBand: { height: 180, alignItems: 'center', justifyContent: 'center' },
  bigFlag: { fontSize: 96, lineHeight: 110 },
  dek: { fontSize: 19, lineHeight: 29 },
  body: { fontSize: 17, lineHeight: 27 },
  li: { flexDirection: 'row', gap: Spacing.two },
});
