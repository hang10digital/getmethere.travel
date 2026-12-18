import { Image } from '@/components/image';
import { useProVisible } from '@/lib/site-settings';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { onPhotoText, PhotoScrim } from './photo-scrim';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { useMic } from '@/components/mic-button';
import { CharCount, ErrorText, Grid } from '@/components/ui';
import { Accent, coverGradient, Spacing, Radius } from '@/constants/theme';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { useTheme } from '@/hooks/use-theme';
import { formatCredits, mainPlace, type AiCredits, type SavedDraft } from '@/lib/ai-trip';
import { curatedCover } from '@/lib/city-photos';
import { CITY_COVERS } from '@/lib/city-covers-data';
import { formatDay } from '@/lib/dates';
import { myAiTrips } from '@/lib/api';
import type { Trip } from '@/lib/types';
import { TripCard, TripGrid } from '@/components/trip-card';

/*
 * The look of the AI Planner's start page: a photo hero with the prompt box, example trips as photo cards,
 * a How it works strip, recent drafts as cards, and a loading state while a draft is written.
 * All behaviour lives in src/app/trips/ai.tsx; these only draw it.
 */

const native = Platform.OS !== 'web';
const photo = (key: string) => curatedCover(key)?.url;

/**
 * Hero photos: a different one on each visit, never the same twice in a row. A mix of beaches, cities,
 * deserts, snow, lakes, jungle and safari (all hand-picked city covers, so they're freely licensed and
 * credited). Keep them landscape and fairly calm so the white text stays readable. The example cards' cities
 * (AI_EXAMPLES) are left out so the same photo doesn't show twice on the page.
 */
export const HERO_PHOTOS: { key: string; place: string }[] = [
  { key: 'queenstown', place: 'Queenstown, New Zealand' },
  { key: 'baa atoll', place: 'Baa Atoll, Maldives' },
  { key: 'death valley', place: 'Death Valley, California' },
  { key: 'zermatt', place: 'Zermatt, Switzerland' },
  { key: 'hong kong', place: 'Hong Kong' },
  { key: 'positano', place: 'Positano, Italy' },
  { key: 'uyuni', place: 'Salar de Uyuni, Bolivia' },
  { key: 'ha long bay', place: 'Ha Long Bay, Vietnam' },
  { key: 'el calafate', place: 'Perito Moreno Glacier, Argentina' },
  { key: 'maasai mara', place: 'Maasai Mara, Kenya' },
  { key: 'raja ampat', place: 'Raja Ampat, Indonesia' },
  { key: 'cappadocia', place: 'Cappadocia, Türkiye' },
  { key: 'new york', place: 'New York' },
  { key: 'san pedro de atacama', place: 'Atacama Desert, Chile' },
  { key: 'ubud', place: 'Jatiluwih rice terraces, Bali' },
  { key: 'jasper', place: 'Maligne Lake, Jasper' },
  { key: 'los cabos', place: 'Cabo San Lucas, Mexico' },
  { key: 'iguazu', place: 'Iguazú Falls' },
  { key: 'hallstatt', place: 'Hallstatt, Austria' },
  { key: 'moab', place: 'Delicate Arch, Utah' },
].filter((h) => curatedCover(h.key));

const LAST_HERO = 'getmethere-ai-hero';

/** Picks this visit's hero photo once, avoiding the one shown last time. */
export function useHeroPhoto() {
  const [pick] = useState(() => {
    let last = -1;
    try {
      last = Number(globalThis.localStorage?.getItem(LAST_HERO) ?? -1);
    } catch {}
    let i = Math.floor(Math.random() * HERO_PHOTOS.length);
    if (HERO_PHOTOS.length > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (HERO_PHOTOS.length - 1))) % HERO_PHOTOS.length;
    try {
      globalThis.localStorage?.setItem(LAST_HERO, String(i));
    } catch {}
    const h = HERO_PHOTOS[i];
    return { ...h, cover: curatedCover(h.key)! };
  });
  return pick;
}

/**
 * Example trips for "Need a spark?", each with a hand-picked city cover (city-covers-data.ts) so they load fast
 * and look good. Every cover is a different city (so no photo repeats), and none is a hero photo. Six random
 * ones show on each visit (see useExamples).
 */
export const AI_EXAMPLES: { place: string; prompt: string; cover: string }[] = [
  { place: 'Japan', prompt: '10 days in Japan in April, food and hiking', cover: 'kyoto' },
  { place: 'Lisbon', prompt: 'Long weekend in Lisbon with my wife, great restaurants and views', cover: 'lisbon' },
  { place: 'Iceland', prompt: 'Two weeks road tripping Iceland in a campervan this summer', cover: 'reykjavík' },
  { place: 'Bali', prompt: 'Family week in Bali with two kids, beaches, temples and easy days', cover: 'bali' },
  { place: 'Santorini', prompt: 'Honeymoon in Santorini and the Amalfi Coast in September', cover: 'santorini' },
  { place: 'Banff', prompt: 'Five days hiking around Banff and Lake Louise, cosy cabins', cover: 'banff' },
  { place: 'San Diego', prompt: 'Relaxed beach weekend in San Diego with tacos, surf lessons and sunsets', cover: 'san diego' },
  { place: 'Encinitas', prompt: 'Easy two-night surf trip up the coast from San Diego to Encinitas', cover: 'encinitas' },
  { place: 'Temecula', prompt: 'Girls weekend wine tasting in Temecula, spa and a great dinner', cover: 'temecula' },
  { place: 'Paris', prompt: 'Five days in Paris for our anniversary, museums, bakeries and a river cruise', cover: 'paris' },
  { place: 'Rome', prompt: 'Long weekend in Rome with friends, pasta, ruins and late nights', cover: 'rome' },
  { place: 'Barcelona', prompt: 'A week in Barcelona in May: Gaudí, tapas and a beach day', cover: 'barcelona' },
  { place: 'Edinburgh', prompt: 'Four cosy days in Edinburgh at New Year with whisky and castle views', cover: 'edinburgh' },
  { place: 'Copenhagen', prompt: 'Foodie weekend in Copenhagen, bikes, bakeries and harbour swims', cover: 'copenhagen' },
  { place: 'Marrakech', prompt: 'Five days in Marrakech with a desert night, souks and a hammam', cover: 'marrakech' },
  { place: 'Cape Town', prompt: 'Ten days in Cape Town and the winelands, penguins, hikes and great food', cover: 'cape town' },
  { place: 'Tokyo', prompt: 'Solo week in Tokyo, ramen, record shops, and a day trip to Hakone', cover: 'tokyo' },
  { place: 'Seoul', prompt: 'Five days in Seoul with friends, street food, K-pop and night markets', cover: 'seoul' },
  { place: 'Bangkok', prompt: 'Budget week in Bangkok and Chiang Mai, temples, street food and elephants', cover: 'bangkok' },
  { place: 'Hanoi', prompt: 'Two weeks in Vietnam from Hanoi to Hoi An, mostly food and scooters', cover: 'hanoi' },
  { place: 'Sydney', prompt: 'Two weeks in Australia: Sydney, a Great Barrier Reef dive and the outback', cover: 'sydney' },
  { place: 'Hawaii', prompt: 'Family week on Maui in July, snorkelling, waterfalls and a sunrise at Haleakalā', cover: 'maui' },
  { place: 'Kauai', prompt: 'Quiet week on Kauai for two, coastal hikes, beaches and sunsets', cover: 'kauai' },
  { place: 'Grand Canyon', prompt: 'Southwest road trip from Las Vegas: Grand Canyon, Sedona and Zion in a week', cover: 'grand canyon' },
  { place: 'New Orleans', prompt: 'Long weekend in New Orleans with friends, jazz, beignets and a swamp tour', cover: 'new orleans' },
  { place: 'Chicago', prompt: 'Four days in Chicago in fall, architecture boat tour, deep dish and live blues', cover: 'chicago' },
  { place: 'Whistler', prompt: 'Week in Vancouver and Whistler in February, skiing then a hot tub', cover: 'whistler' },
  { place: 'Mexico City', prompt: 'Five days in Mexico City, tacos, museums and a day at the pyramids', cover: 'mexico city' },
  { place: 'Buenos Aires', prompt: 'Ten days in Buenos Aires and Mendoza, steak, tango and Malbec', cover: 'buenos aires' },
  { place: 'Rio de Janeiro', prompt: 'Week in Rio de Janeiro in February, beaches, samba and Sugarloaf at sunset', cover: 'rio de janeiro' },
  { place: 'Patagonia', prompt: 'Eight days trekking Torres del Paine, the W circuit, tents or refugios', cover: 'torres del paine' },
  { place: 'Cusco', prompt: 'Ten days in Peru: Cusco, the Sacred Valley and Machu Picchu', cover: 'cusco' },
  { place: 'Lake Como', prompt: 'Slow week on Lake Como with the kids, boat rides, gelato and villages', cover: 'lake como' },
  { place: 'Prague', prompt: 'Christmas markets weekend in Prague and Vienna, trains and hot wine', cover: 'prague' },
  { place: 'Budapest', prompt: 'Four days in Budapest with friends, thermal baths and ruin bars', cover: 'budapest' },
  { place: 'Amsterdam', prompt: 'Spring week in Amsterdam, tulips, canals and bike rides to the coast', cover: 'amsterdam' },
  { place: 'Mykonos', prompt: 'Greek island hopping with friends in June, Mykonos, Naxos and Paros', cover: 'mykonos' },
  { place: 'Dubrovnik', prompt: 'Ten days on the Croatian coast, Dubrovnik, Hvar and island ferries', cover: 'dubrovnik' },
  { place: 'Istanbul', prompt: 'Five days in Istanbul with my mum, bazaars, mosques and Turkish breakfasts', cover: 'istanbul' },
  { place: 'Zanzibar', prompt: 'Beach week in Zanzibar after a short Tanzania safari, relaxed and romantic', cover: 'zanzibar' },
  { place: 'Singapore', prompt: 'Stopover in Singapore, hawker centres, gardens and a night safari', cover: 'singapore' },
  { place: 'Lake Tahoe', prompt: 'Ski weekend at Lake Tahoe with friends, cabin, fireplace and fresh powder', cover: 'lake tahoe' },
  { place: 'Big Sur', prompt: 'Pacific Coast Highway road trip from San Diego up to Big Sur and Monterey', cover: 'big sur' },
];

/** Example routes for Build a route's "Need a spark?": a country or region, how long, how you travel. */
export const ROUTE_EXAMPLES: { place: string; prompt: string; cover: string }[] = [
  { place: 'Italy', prompt: 'Two weeks in Italy by train: Rome, Florence, Venice and one quiet stop by the sea', cover: 'florence' },
  { place: 'Japan', prompt: 'Ten days in Japan on the rail pass, Tokyo to Kyoto and Osaka with a night in the mountains', cover: 'kyoto' },
  { place: 'Vietnam', prompt: 'Three weeks down Vietnam from Hanoi to Saigon, overnight trains and a few short flights', cover: 'hoi an' },
  { place: 'Portugal & Spain', prompt: 'Lisbon to Seville in ten days, slow trains and buses, lots of food', cover: 'seville' },
  { place: 'Central Europe', prompt: 'Berlin, Prague, Vienna and Budapest by train in two weeks at Christmas', cover: 'vienna' },
  { place: 'Thailand & Laos', prompt: 'Bangkok to Luang Prabang overland in two weeks, Chiang Mai on the way', cover: 'luang prabang' },
  { place: 'Peru', prompt: 'Lima to Cusco and Machu Picchu in ten days, flying one leg and slow on the rest', cover: 'cusco' },
  { place: 'California', prompt: 'Road trip from San Diego to San Francisco in a week, beaches and small towns', cover: 'san francisco' },
  { place: 'Canada', prompt: 'Vancouver to Banff by car in eight days, lakes and short hikes', cover: 'banff' },
  { place: 'Greece', prompt: 'Athens and three islands by ferry in two weeks, not too many moves', cover: 'santorini' },
  { place: 'Scandinavia', prompt: 'Copenhagen, Stockholm and the fjords at Bergen in twelve days, all by train', cover: 'bergen' },
  { place: 'Australia & NZ', prompt: 'Sydney, Melbourne and Queenstown in three weeks, mostly flying', cover: 'queenstown' },
  { place: 'Mexico', prompt: 'Mexico City to Oaxaca and the coast in two weeks by bus', cover: 'oaxaca' },
  { place: 'Morocco', prompt: 'Ten days from Marrakech over the mountains to the desert and back by car', cover: 'marrakech' },
  { place: 'France', prompt: 'Paris down to Nice by fast train in nine days, wine country on the way', cover: 'nice' },
  { place: 'Southeast Asia', prompt: 'Singapore, Bali and Bangkok in three weeks with cheap flights between', cover: 'bali' },
];

/** Picks a fresh random set of examples on each visit: no two from the same city, none repeating the cover. */
export function pickExamples(count = 6, avoid: string[] = [], from: typeof AI_EXAMPLES = AI_EXAMPLES): typeof AI_EXAMPLES {
  const pool = [...from];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Ideas shown a moment ago go to the back, so a shuffle brings new ones.
  pool.sort((a, b) => Number(avoid.includes(a.cover)) - Number(avoid.includes(b.cover)));
  const seen = new Set<string>();
  const out: typeof AI_EXAMPLES = [];
  for (const e of pool) {
    if (seen.has(e.cover) || seen.has(e.place) || !curatedCover(e.cover)) continue;
    seen.add(e.cover);
    seen.add(e.place);
    out.push(e);
    if (out.length === count) break;
  }
  return out;
}

/** A photo for a saved draft: the hand-picked cover of its main stay's city, or of a city named in its title or brief. */
export function draftPhoto(r: SavedDraft): string | undefined {
  const main = mainPlace(r.draft)?.split(',')[0].trim().toLowerCase();
  if (main && CITY_COVERS[main]) return photo(main);
  const text = `${r.draft.title} ${r.prompt}`.toLowerCase();
  const key = Object.keys(CITY_COVERS).find((k) => k.length > 3 && new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text));
  return key ? photo(key) : undefined;
}

/** "✨ 10,493 Travel credits · ~1,000 a draft · Get more", as a quiet glassy pill (on the hero) or a plain one. */
export function CreditsBadge({ credits, used, perDraft, onDark, unit = 'a draft' }: { credits: AiCredits; used?: number; perDraft: number; onDark?: boolean; unit?: string }) {
  const theme = useTheme();
  const phone = useWindowDimensions().width < 640;
  const fg = onDark ? '#ffffff' : theme.text;
  const soft = onDark ? 'rgba(255,255,255,0.8)' : theme.textSecondary;
  const extra = [
    used ? `this draft used ${formatCredits(used)}` : `~${formatCredits(perDraft)} ${unit}`,
    credits.rollover ? `${formatCredits(credits.rollover)} from last month end this month` : '',
    credits.monthlyAllowance ? `+${formatCredits(credits.monthlyAllowance)} on the 1st` : '',
  ].filter(Boolean);
  return (
    <Pressable
      onPress={() => router.push('/pricing')}
      accessibilityRole="link"
      accessibilityLabel={`${formatCredits(credits.total)} Travel credits. ${extra.join('. ')}. Get more`}
      style={({ pressed }) => [
        styles.badge,
        onDark ? styles.badgeDark : { backgroundColor: theme.backgroundElement },
        { opacity: pressed ? 0.8 : 1 },
      ]}>
      <ThemedText type="small" style={{ color: fg, fontWeight: '700' }}>
        ✨ {formatCredits(credits.total)} credits
      </ThemedText>
      {phone ? null : (
        <ThemedText type="small" style={{ color: soft, fontSize: 12 }} numberOfLines={1}>
          {extra.join(' · ')}
        </ThemedText>
      )}
      <ThemedText type="small" style={{ color: onDark ? '#9FF0E2' : Accent, fontWeight: '700', fontSize: 12 }}>
        Get more
      </ThemedText>
    </Pressable>
  );
}

/** The photo hero with the big prompt box, the details in use as chips, and the Draft button. */
export function AiHero({
  prompt,
  onPrompt,
  max,
  chips,
  detailsOpen,
  onDetails,
  detailCount,
  action,
  badge,
  editing,
  tabs,
  loading,
  headline,
  placeholder,
  tip,
  noDetails,
  detailsName = 'Trip details',
}: {
  /** "Route details" on Build a route. */
  detailsName?: string;
  /** Other AI pages (Build a route) reuse the hero with their own words. */
  headline?: string;
  placeholder?: string;
  tip?: string;
  /** No trip details button (Build a route). */
  noDetails?: boolean;
  prompt: string;
  onPrompt: (t: string) => void;
  max: number;
  /** Trip details in use: "from SBA", "Adventure"... */
  chips: string[];
  detailsOpen: boolean;
  onDetails: () => void;
  detailCount: number;
  /** The Draft button (and Cancel when editing a brief). */
  action: ReactNode;
  badge?: ReactNode;
  /** Editing the brief of an existing draft. */
  editing?: boolean;
  /** Plan a trip / Ask anything switch, in place of the eyebrow. */
  tabs?: ReactNode;
  /** While a draft is written: shown in place of the prompt box, so it's on screen without scrolling. */
  loading?: ReactNode;
}) {
  const theme = useTheme();
  const width = useWindowDimensions().width;
  const phone = width < 640;
  const hero = useHeroPhoto();
  const { mic, listening, error: micError } = useMic(prompt, (t) => onPrompt(t.slice(0, max)), { size: 36 });
  // Grows with a long brief (typed or spoken) instead of scrolling inside a small box.
  const promptRef = useRef<ComponentRef<typeof TextInput>>(null);
  const promptBox = useGrowingInput(promptRef, phone ? 130 : 120, 340, prompt);
  return (
    // Phones: edge to edge and up to the header, so the brief gets the whole width.
    <View style={[styles.hero, phone && styles.heroPhone, phone && !editing && styles.heroBleedTop]}>
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Image source={{ uri: hero.cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityLabel={hero.place} />
      <LinearGradient
        colors={['rgba(4,30,40,0.55)', 'rgba(4,30,40,0.35)', 'rgba(4,30,40,0.8)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.heroInner, phone && { padding: Spacing.three, paddingTop: Spacing.four }]}>
        <View style={styles.heroTop}>
          {tabs ?? <ThemedText style={styles.eyebrow}>✨ AI PLANNER</ThemedText>}
          {badge}
        </View>
        <View style={{ gap: Spacing.two, maxWidth: 680 }}>
          <ThemedText style={[styles.headline, phone && { fontSize: 32, lineHeight: 38 }]}>
            {editing ? 'Start this trip over' : (headline ?? 'Where to next?')}
          </ThemedText>
          {/* No intro line on the start page: the tip under the box says what to write. */}
          {editing ? (
            <ThemedText style={styles.sub}>Change the brief and get a whole new plan. To tweak the plan you have, use the chat instead.</ThemedText>
          ) : null}
        </View>
        {loading ?? (
          <View style={[styles.promptCard, { backgroundColor: theme.background }]}>
            <TextInput
              ref={promptRef}
              value={prompt}
              onChangeText={onPrompt}
              multiline
              maxLength={max}
              placeholder={listening ? 'Listening… describe your trip' : (placeholder ?? "10 days in Japan in April, leaving from LA. We love food and hiking, not too rushed.")}
              placeholderTextColor={theme.textSecondary}
              style={[styles.promptInput, { color: theme.text }, phone && { fontSize: 17, lineHeight: 24, minHeight: 130, padding: Spacing.three }, Platform.OS === 'web' && { height: promptBox.height }]}
              onContentSizeChange={promptBox.onContentSizeChange}
              accessibilityLabel="Describe your trip"
            />
            {micError ? (
              <View style={{ paddingHorizontal: Spacing.three, paddingBottom: Spacing.two }}>
                <ErrorText message={micError} />
              </View>
            ) : null}
            {/* Inside the box: the details as chips, then the count and the mic. On phones the Draft button gets its own full-width row. */}
            <View style={[styles.promptBar, phone && styles.promptBarPhone, { borderTopColor: theme.backgroundSelected }]}>
              <View style={[styles.chips, phone && styles.chipsPhone]}>
                {chips.map((c) => (
                  <Pressable key={c} onPress={onDetails} accessibilityRole="button" accessibilityLabel={`${detailsName}: ${c}. Edit ${detailsName.toLowerCase()}`} style={[styles.ctxChip, { backgroundColor: theme.backgroundElement }]}>
                    <ThemedText type="small" style={{ fontSize: 13 }} numberOfLines={1}>
                      {[chipIcon(c), c].filter(Boolean).join(' ')}
                    </ThemedText>
                  </Pressable>
                ))}
                {(phone && chips.length) || noDetails ? null : (
                <Pressable
                  onPress={onDetails}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: detailsOpen }}
                  style={[styles.ctxChip, styles.ctxEdit, { borderColor: detailsOpen ? Accent : theme.backgroundSelected }]}>
                  <ThemedText type="small" style={{ fontSize: 13, color: Accent, fontWeight: '700' }} numberOfLines={1}>
                    {detailsOpen ? `Hide ${detailsName.toLowerCase()} ▴` : detailCount ? `Edit ${detailsName.toLowerCase()}` : `+ ${detailsName}`}
                  </ThemedText>
                </Pressable>
                )}
              </View>
              <View style={[styles.promptActions, phone && { gap: Spacing.one, flexWrap: 'nowrap' }]}>
                <CharCount value={prompt} max={max} />
                {phone && !noDetails ? (
                  // Phones: trip details as an icon that never scrolls out of view.
                  <Pressable
                    onPress={onDetails}
                    accessibilityRole="button"
                    accessibilityLabel={detailsOpen ? `Hide ${detailsName.toLowerCase()}` : `Edit ${detailsName.toLowerCase()}`}
                    accessibilityState={{ expanded: detailsOpen }}
                    hitSlop={6}
                    style={[styles.detailsIcon, detailsOpen && { backgroundColor: Accent + '22' }]}>
                    <LineIcon name="sliders" color={detailsOpen ? Accent : theme.textSecondary} size={20} />
                  </Pressable>
                ) : null}
                {mic}
                {phone ? null : action}
              </View>
            </View>
            {phone ? <View style={styles.promptActionPhone}>{action}</View> : null}
          </View>
        )}
        {editing || loading ? null : (
          <ThemedText style={styles.tipLine}>
            {tip ?? 'ⓘ Best results: say how long, roughly when, who’s going, your pace and one or two must-sees.'}
          </ThemedText>
        )}
        <Pressable
          onPress={() => hero.cover.link && Linking.openURL(hero.cover.link)}
          accessibilityRole="link"
          accessibilityLabel={`Photo: ${hero.place}. ${hero.cover.credit ?? ''}`}
          style={styles.heroCredit}>
          <ThemedText style={styles.heroCreditText} numberOfLines={1}>
            📍 {hero.place}
            {phone ? '' : ` · ${hero.cover.credit ?? ''}`}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

export function chipIcon(c: string) {
  if (c.startsWith('from ')) return '✈️';
  if (/adult|kid|friend/.test(c)) return '👥';
  if (/must-do/.test(c)) return '📌';
  if (/\$/.test(c)) return '💰';
  if (/day|week|month|spring|summer|autumn|fall|winter|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(c)) return '🗓️';
  return '';
}

/**
 * The draft's hero: the same big photo, glass and white type as the start page, so the step after
 * "Draft my trip" feels like the same place. On phones it runs edge to edge like the start hero.
 * Kept calm: back link and the small icon tools on one top row, then the title, one meta line and the trip at a
 * glance as one quiet line. The AI's pitch sits under the photo (trips/ai.tsx), so the cover stays a photo. `actions` (Save as trip on wide screens, or Delete?) sits last.
 */
export function DraftHero({
  title,
  where,
  meta,
  coverUrl,
  top,
  tools,
  actions,
}: {
  title: string;
  /** "📍 Mexico City · Fri, Feb 12 to Sun, Feb 14", under the title on wide screens (under the photo on phones). */
  meta?: string;
  /** For the photo's label. */
  where?: string;
  coverUrl?: string;
  /** Back link, top left. */
  top: ReactNode;
  /** Small round icon buttons, top right (details, start over, delete). */
  tools?: ReactNode;
  actions?: ReactNode;
}) {
  const phone = useWindowDimensions().width < 640;
  return (
    <View style={[styles.hero, styles.draftHero, phone && [styles.heroPhone, styles.heroBleedTop, { minHeight: 380 }]]}>
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {coverUrl ? <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityLabel={where} /> : null}
      {/* A light shade at the top for the buttons, and the site's photo shade at the bottom so the title
          reads on bright photos too (white Santorini, snow, beaches). */}
      <LinearGradient colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} locations={[0, 0.35]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <PhotoScrim reach={0.6} />
      <View style={[styles.heroInner, styles.draftHeroInner, phone && { padding: Spacing.three, paddingTop: Spacing.three, gap: Spacing.three }]}>
        <View style={[styles.heroTop, { flexWrap: 'nowrap' }]}>
          {top}
          {tools ? <View style={styles.draftActions}>{tools}</View> : null}
        </View>
        <View style={{ flexGrow: 1, minHeight: Spacing.five }} />
        {/* Only the title (and on wide screens where and when) on the photo; the pitch and the numbers sit under it (trips/ai.tsx). */}
        <View style={styles.draftBottom}>
          <View style={{ gap: Spacing.one, maxWidth: 1080, flexShrink: 1 }}>
            <ThemedText style={styles.draftEyebrowText}>✨ AI DRAFT · NOT SAVED YET</ThemedText>
            <ThemedText style={[styles.headline, styles.draftTitle, phone && { fontSize: 28, lineHeight: 34 }]}>{title}</ThemedText>
            {meta && !phone ? <ThemedText style={styles.draftMeta}>{meta}</ThemedText> : null}
          </View>
          {actions ? <View style={[styles.draftActions, phone && { width: '100%', flexWrap: 'wrap' }]}>{actions}</View> : null}
        </View>
      </View>
    </View>
  );
}

/** A small round frosted icon button for a photo: Edit details, Start over, Delete. The label shows as a tooltip on web. */
export function GlassIconButton({ icon, label, onPress, disabled, on, danger }: { icon: LineIconName; label: string; onPress: () => void; disabled?: boolean; on?: boolean; danger?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title={label}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.glassIcon,
        (hovered || on) && { backgroundColor: 'rgba(255,255,255,0.3)' },
        { opacity: disabled ? 0.55 : pressed ? 0.8 : 1 },
      ]}>
      <LineIcon name={icon} color={danger ? '#FFB4B4' : '#ffffff'} size={18} />
    </Pressable>
  );
}

/** A frosted button for use on a photo: Edit details, Start over, ← All drafts. */
export function GlassButton({ label, onPress, disabled, danger, small, accessibilityLabel }: { label: string; onPress: () => void; disabled?: boolean; danger?: boolean; small?: boolean; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.glassBtn,
        small && { paddingVertical: 7, paddingHorizontal: 14 },
        hovered && { backgroundColor: 'rgba(255,255,255,0.26)' },
        { opacity: disabled ? 0.55 : pressed ? 0.8 : 1 },
      ]}>
      <ThemedText style={{ color: danger ? '#FFB4B4' : '#ffffff', fontWeight: '800', fontSize: small ? 14 : 15 }} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/**
 * The AI Planner's three modes as a frosted switch on the hero photo: plan a whole trip (/trips/ai), build a
 * route of cities and nights (/routes/build, Mark 2026-12-17) or ask anything about travel (/ask). Each is its
 * own page, so links and Back work as usual. Phones get short labels so all three fit on one line.
 */
export function AiModeTabs({ current }: { current: 'plan' | 'route' | 'ask' }) {
  const phone = useWindowDimensions().width < 640;
  const tabs = [
    { key: 'plan', label: phone ? '✨ Plan' : '✨ Plan a trip', href: '/trips/ai' },
    { key: 'route', label: phone ? '🧭 Route' : '🧭 Build a route', href: '/routes/build' },
    { key: 'ask', label: phone ? '💬 Ask' : '💬 Ask anything', href: '/ask' },
  ] as const;
  return (
    <View style={styles.modeTabs} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.key === current;
        return (
          <Pressable
            key={t.key}
            onPress={() => !on && router.replace(t.href)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.modeTab, on ? styles.modeTabOn : hovered ? { backgroundColor: 'rgba(255,255,255,0.12)' } : null]}>
            <ThemedText style={[styles.modeText, on && { color: '#0B3D4A' }]}>{t.label}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The big "✨ Draft my trip" button: primary (green), or with quiet a secondary (outlined) one. */
export function DraftButton({ label, onPress, disabled, quiet, compact, block }: { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean; /** Less side padding, for tight rows on phones. */ compact?: boolean; /** Fill the row (phones). */ block?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.draftBtn,
        compact && { paddingHorizontal: 14 },
        block && { flexGrow: 1, alignItems: 'center' },
        // quiet = a secondary button (outlined), so only the main action is green.
        quiet ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.textSecondary + '66' } : { backgroundColor: hovered ? '#0B8A78' : Accent },
        !quiet && styles.draftShadow,
        { opacity: disabled ? 0.6 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}>
      <ThemedText numberOfLines={1} style={{ color: quiet ? theme.text : '#ffffff', fontWeight: '800', fontSize: 16 }}>{label}</ThemedText>
    </Pressable>
  );
}

/** Example trips as photo cards. Tapping one puts it in the prompt box. */
export function ExampleCards({
  selected,
  onPick,
  pool = AI_EXAMPLES,
  sub = 'Tap a trip to start from it, then make it yours.',
}: {
  selected: string;
  onPick: (p: string) => void;
  /** Build a route passes ROUTE_EXAMPLES. */
  pool?: typeof AI_EXAMPLES;
  sub?: string;
}) {
  const width = useWindowDimensions().width;
  const phone = width < 640;
  const [examples, setExamples] = useState(() => pickExamples(6, [], pool));
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead
        title="Need a spark?"
        sub={sub}
        right={
          <Pressable
            onPress={() => setExamples((cur) => pickExamples(6, cur.map((x) => x.cover), pool))}
            accessibilityRole="button"
            accessibilityLabel="Show new ideas"
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.shuffle, { borderColor: Accent, opacity: pressed ? 0.7 : 1, backgroundColor: hovered ? Accent + '18' : 'transparent' }]}>
            <ThemedText style={{ color: Accent, fontWeight: '800', fontSize: 14 }}>🔀 Shuffle</ThemedText>
          </Pressable>
        }
      />
      {phone ? (
        // Phones: one swipe row of wide cards (the next one peeks in), so each idea reads in two lines.
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sparkScroll} contentContainerStyle={styles.sparkRow}>
          {examples.map((e) => (
            <View key={e.prompt} style={{ width: Math.round((Math.min(width, 640) - 32) * 0.8) }}>
              <PhotoCard uri={photo(e.cover)} seed={e.place} height={150} selected={selected === e.prompt} onPress={() => onPick(e.prompt)} label={`Use example: ${e.prompt}`}>
                <ThemedText style={styles.cardKicker}>{e.place.toUpperCase()}</ThemedText>
                <ThemedText style={[styles.cardText, { fontSize: 15, lineHeight: 20 }]} numberOfLines={2}>
                  {e.prompt}
                </ThemedText>
              </PhotoCard>
            </View>
          ))}
        </ScrollView>
      ) : (
        <Grid minWidth={250} max={3} min={1} gap={Spacing.three} rowGap={Spacing.three}>
          {examples.map((e) => (
            <PhotoCard key={e.prompt} uri={photo(e.cover)} seed={e.place} height={190} selected={selected === e.prompt} onPress={() => onPick(e.prompt)} label={`Use example: ${e.prompt}`}>
              <ThemedText style={styles.cardKicker}>{e.place.toUpperCase()}</ThemedText>
              <ThemedText style={styles.cardText} numberOfLines={3}>
                {e.prompt}
              </ThemedText>
            </PhotoCard>
          ))}
        </Grid>
      )}
    </View>
  );
}

function PhotoCard({
  uri,
  seed,
  height,
  selected,
  onPress,
  label,
  children,
}: {
  uri?: string;
  seed: string;
  height: number;
  selected?: boolean;
  onPress: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected }}>
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
        <View style={[styles.photoCard, { height }, selected && styles.photoSelected, { transform: [{ scale: pressed ? 0.98 : hovered ? 1.015 : 1 }] }]}>
          <LinearGradient colors={coverGradient(seed)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} /> : null}
          <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.15)', 'rgba(0,0,0,0.78)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={styles.photoText}>{children}</View>
          {selected ? (
            <View style={styles.tick}>
              <ThemedText style={{ color: '#ffffff', fontWeight: '800', fontSize: 13 }}>✓ In your brief</ThemedText>
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

export function SectionHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  // Title and its link/button on one line, the note full width under them (no squeezed two columns on phones).
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three }}>
        <ThemedText style={[styles.sectionTitle, { flexShrink: 1 }]} numberOfLines={1}>
          {title}
        </ThemedText>
        {right}
      </View>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}

const STEPS: [string, string, string][] = [
  ['💬', 'Tell us the trip', 'A sentence is enough: where, roughly when, who is going and what you love.'],
  ['🗺️', 'Get a day-by-day draft', 'Flights, places to stay and things to do, mixed with places other travellers rate.'],
  ['✏️', 'Tweak it, then save', 'Ask for changes in the chat. Save it as your trip when it feels right.'],
];

export const ROUTE_STEPS: [string, string, string][] = [
  ['💬', 'Say where and how long', 'A country or region, how many days and how you like to get around.'],
  ['🧭', 'Get cities and nights', 'A route on the map with nights in each stop and travel time for every hop.'],
  ['🗺️', 'Tweak it, then make a trip', 'Move stops, change nights, add the places others go next. Then turn it into a trip.'],
];

/** Three steps from a sentence to a saved trip (or a route, with ROUTE_STEPS). */
export function HowItWorks({ steps = STEPS }: { steps?: [string, string, string][] }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead title="How it works" />
      <Grid minWidth={240} max={3} rowGap={Spacing.three}>
        {steps.map(([icon, title, text], n) => (
          <View key={title} style={[styles.step, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.stepTop}>
              <View style={[styles.stepIcon, { backgroundColor: theme.background }]}>
                <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{icon}</ThemedText>
              </View>
              <ThemedText style={[styles.stepNum, { color: theme.textSecondary }]}>{n + 1}</ThemedText>
            </View>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {text}
            </ThemedText>
          </View>
        ))}
      </Grid>
    </View>
  );
}

const TIPS: [string, string, string][] = [
  ['🗓️', 'Say how long and when', '“10 days in late April” beats “a trip to Japan”. Exact dates? Add them in Trip details.'],
  ['👥', 'Say who is going', '“With my wife”, “two kids aged 6 and 9” or “solo” changes the stays, the pace and the evenings.'],
  ['❤️', 'Name what you love', 'Food, hiking, museums, nightlife, beaches. A few words is plenty.'],
  ['📌', 'List your must-dos', 'Anything you can’t miss: “sunrise at Fushimi Inari”, “one great sushi dinner”.'],
  ['🐢', 'Pick a pace', '“Not too rushed” or “pack it in”. Trip details also has a Pace setting.'],
  ['💬', 'Then chat to tweak it', 'Don’t start over for small things. Ask: “swap day 3 for a beach day” or “cheaper hotel”.'],
];

export const ROUTE_TIPS: [string, string, string][] = [
  ['🗓️', 'Say how many days', '“Two weeks” sets how many stops fit. Fewer moves means more time in each place.'],
  ['🚆', 'Say how you travel', 'Train, car, bus, ferry or short flights. It changes which cities make sense.'],
  ['📍', 'Name a start or end', '“Starting in Rome” or “ending near the airport in Lisbon” keeps the route one way.'],
  ['🏖️', 'Mix big and small', 'Ask for “one quiet stop by the sea” or “a night in the mountains” between big cities.'],
  ['🌙', 'Two nights or more', 'One-night stops eat a day in travel. Two or three nights per stop feels calmer.'],
  ['💬', 'Then change it', 'Ask “add a beach stop”, “swap Milan for Bologna” or “make it ten days”.'],
];

/** A short guide to writing a brief that gets a great first draft (or route, with ROUTE_TIPS). */
export function DraftTips({
  title = 'Tips for a great draft',
  sub = 'The more the planner knows, the less you need to change later.',
  tips = TIPS,
}: {
  title?: string;
  sub?: string;
  tips?: [string, string, string][];
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead title={title} sub={sub} />
      <Grid minWidth={300} max={3} rowGap={Spacing.two} gap={Spacing.two}>
        {tips.map(([icon, title, text]) => (
          <View key={title} style={[styles.tip, { borderColor: theme.backgroundSelected }]}>
            <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{icon}</ThemedText>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <ThemedText type="smallBold">{title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {text}
              </ThemedText>
            </View>
          </View>
        ))}
      </Grid>
    </View>
  );
}

/** Recent drafts as photo cards: tap to pick the draft back up, × to remove it. */
export function RecentDraftCards({ drafts, onOpen, onRemove }: { drafts: SavedDraft[]; onOpen: (r: SavedDraft) => void; onRemove: (r: SavedDraft) => void }) {
  const theme = useTheme();
  const [all, setAll] = useState(false);
  const shown = all ? drafts : drafts.slice(0, 6);
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead
        title="Your drafts"
        sub="Not saved yet. Only you see them, and we keep your last 20 for 90 days."
        right={
          drafts.length > 6 ? (
            <Pressable onPress={() => setAll((a) => !a)} accessibilityRole="button" hitSlop={6}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                {all ? 'Show fewer' : `View all ${drafts.length}`}
              </ThemedText>
            </Pressable>
          ) : null
        }
      />
      <Grid minWidth={250} max={3} rowGap={Spacing.three}>
        {shown.map((r) => {
          const uri = draftPhoto(r);
          return (
            <View key={r.id} style={[styles.draftCard, { backgroundColor: theme.backgroundElement }]}>
              <Pressable onPress={() => onOpen(r)} accessibilityRole="button" accessibilityLabel={`Open draft ${r.draft.title}`}>
                {(state) => (
                  <View>
                    <View style={styles.draftPhoto}>
                      <LinearGradient colors={coverGradient(r.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
                        {!uri ? <ThemedText style={{ fontSize: 40, lineHeight: 48 }}>✨</ThemedText> : null}
                      </LinearGradient>
                      {uri ? <Image source={{ uri }} style={[StyleSheet.absoluteFill, { opacity: (state as { hovered?: boolean }).hovered ? 0.9 : 1 }]} contentFit="cover" transition={250} /> : null}
                      <View style={styles.draftPill}>
                        <ThemedText style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>{r.draft.items.length} plans</ThemedText>
                      </View>
                    </View>
                    <View style={{ padding: Spacing.three, gap: Spacing.one }}>
                      <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
                        {r.draft.title}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={{ minHeight: 40 }}>
                        {r.prompt}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                        {formatDay(r.createdAt.slice(0, 10))}
                        {r.draft.chat?.some((t) => t.role === 'user') ? ' · has a chat' : ''}
                      </ThemedText>
                    </View>
                  </View>
                )}
              </Pressable>
              <Pressable onPress={() => onRemove(r)} accessibilityRole="button" accessibilityLabel={`Remove draft ${r.draft.title}`} hitSlop={8} style={styles.remove}>
                <ThemedText style={{ color: '#ffffff', fontSize: 14, lineHeight: 16, fontWeight: '700' }}>✕</ThemedText>
              </Pressable>
            </View>
          );
        })}
      </Grid>
    </View>
  );
}

const AI_TRIPS_PAGE = 6;

/**
 * Trips saved from the planner, as trip cards that open the real trip. One row to start; Show all opens
 * them up a page at a time, so it works for 5 trips or 500. Hidden until there is one.
 */
export function AiTripCards() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wide = useWindowDimensions().width >= 900;
  const row = wide ? 3 : 2;
  useEffect(() => {
    let live = true;
    myAiTrips(0, AI_TRIPS_PAGE).then((r) => {
      if (!live) return;
      setTrips(r.trips);
      setTotal(r.total);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!trips.length) return null;
  const more = async () => {
    setLoading(true);
    const r = await myAiTrips(trips.length, AI_TRIPS_PAGE * 4);
    setTrips((t) => [...t, ...r.trips.filter((x) => !t.some((y) => y.id === x.id))]);
    setTotal(r.total);
    setLoading(false);
  };
  const shown = open ? trips : trips.slice(0, row);
  const link = { color: Accent, fontWeight: '700' as const };
  return (
    <View style={{ gap: Spacing.three }}>
      <SectionHead
        title="Your AI trips"
        sub="Drafts you saved. They’re real trips now, in My travel with the rest."
        right={
          total > row ? (
            <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" hitSlop={6}>
              <ThemedText type="small" style={link}>
                {open ? 'Show fewer' : `View all ${total}`}
              </ThemedText>
            </Pressable>
          ) : null
        }
      />
      <TripGrid>
        {shown.map((t) => (
          <TripCard key={t.id} trip={t} note={t.createdAt ? `Saved ${formatDay(t.createdAt.slice(0, 10))}` : undefined} />
        ))}
      </TripGrid>
      {open && trips.length < total ? (
        <Pressable onPress={more} disabled={loading} accessibilityRole="button" style={{ alignSelf: 'center' }} hitSlop={8}>
          <ThemedText type="small" style={link}>
            {loading ? 'Loading...' : `Show more (${total - trips.length} left)`}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const MESSAGES = [
  'Reading your brief…',
  'Picking the best base for each night…',
  'Checking what other travellers loved…',
  'Pacing your days so nothing feels rushed…',
  'Finding flights that fit…',
  'Saving room for a special dinner…',
  'Adding a few back-up ideas…',
  'Putting the finishing touches on it…',
];

export const ROUTE_MESSAGES = [
  'Reading your brief…',
  'Finding the best bases for each part…',
  'Checking routes other travellers took…',
  'Putting the stops in an order that flows…',
  'Sharing out the nights…',
  'Working out how to get between them…',
];

/**
 * While a draft is written (about a minute): a plane on its way, what the planner is doing, and the days taking
 * shape. Build a route passes its own words, a quicker bar and a train.
 */
export function DraftingLoader({
  brief,
  onHero,
  title = 'Planning your trip',
  time = 'About a minute',
  messages = MESSAGES,
  seconds = 60,
  mover = '✈️',
  goal = '🏝️',
}: {
  brief: string;
  /** In the hero, in place of the prompt box (white card). */
  onHero?: boolean;
  title?: string;
  time?: string;
  messages?: string[];
  /** Roughly how long it takes: the bar eases to 92% over this. */
  seconds?: number;
  mover?: string;
  goal?: string;
}) {
  const theme = useTheme();
  const [step, setStep] = useState(0);
  const [fly] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(fly, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: native }));
    // Eases towards the end over about a minute, but never claims to be done.
    const bar = Animated.timing(progress, { toValue: 0.92, duration: seconds * 1000, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    loop.start();
    bar.start();
    const t = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: native }).start(() => {
        setStep((s) => Math.min(s + 1, messages.length - 1));
        Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: native }).start();
      });
    }, Math.max(2500, Math.round((seconds * 1000) / (messages.length + 1))));
    return () => {
      loop.stop();
      bar.stop();
      clearInterval(t);
    };
  }, [fly, progress, fade, seconds, messages.length]);

  const [track, setTrack] = useState(0);
  const x = fly.interpolate({ inputRange: [0, 1], outputRange: [24, Math.max(24, track - 72)] });
  const y = fly.interpolate({ inputRange: [0, 0.5, 1], outputRange: [6, -10, 6] });

  return (
    <View
      style={[styles.loader, { backgroundColor: onHero ? theme.background : theme.backgroundElement }, onHero && styles.loaderHero]}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${title}. ${time}.`}>
      <View style={{ gap: Spacing.one }}>
        <ThemedText style={styles.sectionTitle} numberOfLines={1}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {time} · “{brief}”
        </ThemedText>
      </View>
      <View style={styles.flight} onLayout={(e) => setTrack(e.nativeEvent.layout.width)}>
        <View style={[styles.dashes, { borderColor: theme.textSecondary }]} />
        <ThemedText style={[styles.pin, { left: 0 }]}>📍</ThemedText>
        <ThemedText style={[styles.pin, { right: 0 }]}>{goal}</ThemedText>
        <Animated.View style={[styles.plane, { transform: [{ translateX: x }, { translateY: y }] }]}>
          <ThemedText style={{ fontSize: 26, lineHeight: 32 }}>{mover}</ThemedText>
        </Animated.View>
      </View>
      <View style={[styles.barTrack, { backgroundColor: theme.backgroundSelected }]}>
        <Animated.View style={[styles.barFill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>
      {/* One line: what the planner is doing now. */}
      <Animated.View style={{ opacity: fade }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {messages[step]}
        </ThemedText>
      </Animated.View>
      {onHero ? null : <DraftingDays />}
    </View>
  );
}

/** The days taking shape, faint and pulsing: under the loader, or under the hero while the loader sits in it. */
export function DraftingDays({ label = 'Day' }: { /** "Stop" for Build a route. */ label?: string }) {
  const theme = useTheme();
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: native }),
      ]),
    );
    glow.start();
    return () => glow.stop();
  }, [pulse]);
  const skeleton = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  return (
    <Grid minWidth={200} max={3} rowGap={Spacing.three}>
      {[0, 1, 2].map((d) => (
        <Animated.View key={d} style={[styles.skelDay, { backgroundColor: theme.backgroundElement, opacity: skeleton }]}>
          <View style={[styles.skelPhoto, { backgroundColor: theme.backgroundSelected }]} />
          <ThemedText type="smallBold" themeColor="textSecondary">
            {label} {d + 1}
          </ThemedText>
          <View style={[styles.skelLine, { backgroundColor: theme.backgroundSelected, width: '85%' }]} />
          <View style={[styles.skelLine, { backgroundColor: theme.backgroundSelected, width: '60%' }]} />
          <View style={[styles.skelLine, { backgroundColor: theme.backgroundSelected, width: '72%' }]} />
        </Animated.View>
      ))}
    </Grid>
  );
}

/** Quiet links at the bottom: a blank trip, or a person to plan it. */
export function QuietLinks() {
  const proOn = useProVisible();
  const theme = useTheme();
  const link = { color: theme.textSecondary, textDecorationLine: 'underline' as const };
  return (
    <View style={[styles.quiet, { borderTopColor: theme.backgroundSelected }]}>
      <ThemedText type="small" themeColor="textSecondary">
        Prefer to start from scratch?{' '}
        <ThemedText type="small" style={link} onPress={() => router.push('/trips/new')} accessibilityRole="link">
          Make a blank trip
        </ThemedText>
      </ThemedText>
      {proOn ? <ThemedText type="small" themeColor="textSecondary">
        Rather have a person plan it?{' '}
        <ThemedText type="small" style={link} onPress={() => router.push('/planners')} accessibilityRole="link">
          Find a travel planner
        </ThemedText>
      </ThemedText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shuffle: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  hero: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#0B5D73' },
  heroPhone: { borderRadius: 0, marginHorizontal: -Spacing.four },
  // Only when nothing sits above it (editing a brief shows ← Back to this draft first).
  heroBleedTop: { marginTop: -Spacing.four },
  // One line you can swipe, instead of chips wrapping onto a second row.
  chipsPhone: { flexWrap: 'nowrap', flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, ...(Platform.OS === 'web' ? ({ overflowX: 'auto', scrollbarWidth: 'none' } as object) : null) },
  draftHero: { minHeight: 380 },
  draftHeroInner: { flexGrow: 1, paddingTop: Spacing.four },
  draftEyebrowText: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 1.2, ...onPhotoText },
  draftTitle: { fontSize: 42, lineHeight: 48 },
  draftBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  draftMeta: { color: '#ffffff', fontSize: 15, lineHeight: 21, fontWeight: '700', ...onPhotoText },
  draftActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  glassIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  glassBtn: { borderRadius: Radius.button + 2, paddingVertical: 13, paddingHorizontal: 20, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  heroCredit: { alignSelf: 'flex-end', marginTop: -Spacing.two, maxWidth: '100%' },
  heroCreditText: { color: 'rgba(255,255,255,0.75)', fontSize: 11, lineHeight: 14 },
  heroInner: { padding: Spacing.five, paddingTop: Spacing.four, gap: Spacing.four },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  modeTabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  modeTab: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  modeTabOn: { backgroundColor: '#ffffff' },
  modeText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  eyebrow: { color: '#ffffff', fontSize: 13, fontWeight: '800', letterSpacing: 1.5, ...onPhotoText },
  headline: { color: '#ffffff', fontSize: 46, lineHeight: 52, fontWeight: '800', letterSpacing: -0.5, ...onPhotoText },
  sub: { color: '#ffffff', fontSize: 17, lineHeight: 25, ...onPhotoText },
  promptCard: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  promptInput: {
    minHeight: 120,
    padding: Spacing.four,
    paddingBottom: Spacing.three,
    fontSize: 20,
    lineHeight: 28,
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  promptBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, flexShrink: 1, flexGrow: 1, flexBasis: 300 },
  ctxChip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: 260 },
  ctxEdit: { borderWidth: 1, backgroundColor: 'transparent' },
  // Phones: chips swipe on the left, count + mic stay on the right of the same line.
  promptBarPhone: { flexWrap: 'nowrap', borderTopWidth: 0, gap: Spacing.two, paddingVertical: Spacing.two, paddingRight: Spacing.two },
  promptActionPhone: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  detailsIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  promptActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  draftBtn: { borderRadius: Radius.button + 2, paddingVertical: 14, paddingHorizontal: 26, alignItems: 'center' },
  draftShadow: { shadowColor: Accent, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, flexShrink: 1 },
  badgeDark: { backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  sectionTitle: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
  photoCard: { borderRadius: 18, overflow: 'hidden', backgroundColor: '#1d2a30' },
  photoSelected: { borderWidth: 3, borderColor: Accent },
  photoText: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  cardKicker: { color: '#ffffff', fontSize: 12, fontWeight: '800', letterSpacing: 1.2, opacity: 0.85 },
  cardText: { color: '#ffffff', fontSize: 17, lineHeight: 22, fontWeight: '700' },
  sparkScroll: { marginHorizontal: -Spacing.four },
  sparkRow: { gap: Spacing.two, paddingHorizontal: Spacing.four },
  tick: { position: 'absolute', top: Spacing.two, right: Spacing.two, backgroundColor: Accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  step: { borderRadius: 18, padding: Spacing.four, gap: Spacing.two, height: '100%' },
  stepTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.one },
  stepIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontSize: 34, lineHeight: 40, fontWeight: '800', opacity: 0.35 },
  draftCard: { borderRadius: 18, overflow: 'hidden' },
  draftPhoto: { height: 140, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  draftPill: { position: 'absolute', left: Spacing.two, bottom: Spacing.two, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  remove: { position: 'absolute', top: Spacing.two, right: Spacing.two, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  loader: { borderRadius: 24, padding: Spacing.four, gap: Spacing.four },
  loaderHero: { borderRadius: 18, gap: Spacing.three, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  flight: { height: 44, justifyContent: 'center' },
  dashes: { position: 'absolute', left: 28, right: 28, top: 22, borderTopWidth: 2, borderStyle: 'dashed', opacity: 0.35 },
  pin: { position: 'absolute', top: 8, fontSize: 22, lineHeight: 28 },
  plane: { position: 'absolute', left: 0, top: 4 },
  barTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: Accent },
  skelDay: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  skelPhoto: { height: 90, borderRadius: 12, marginBottom: Spacing.one },
  skelLine: { height: 10, borderRadius: 5 },
  tipLine: { color: 'rgba(255,255,255,0.85)', fontSize: 13, lineHeight: 18, marginTop: -Spacing.two },
  tip: { flexDirection: 'row', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three, height: '100%' },
  quiet: { borderTopWidth: 1, paddingTop: Spacing.three, flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.five, rowGap: Spacing.one },
});

