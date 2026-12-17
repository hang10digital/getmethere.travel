import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportByCode, loungeDetails, loungeKind, type Lounge, type LoungeAccess, type LoungeKind } from '@/lib/lounges';
import { pickFor } from '@/lib/plan-photo';
import { usePlacePhoto } from '@/lib/place-photos';
import { useStandInPool, type StockPhoto } from '@/lib/stock-photos';

import { useThingStats } from './heart-button';
import { CardStats } from './card-stats';
import { AddToTripButton } from './save-to-trip';
import { LookLink } from './look-group';
import { Shelf } from './shelf';
import { ThemedText } from './themed-text';

/** Wikipedia often has a plane, a logo or a terminal map under a lounge's name. Those aren't the lounge. */
const NOT_A_LOUNGE = /map|plan|diagram|terminal|concourse|logo|\.svg|airbus|boeing|a3[0-9]{2}|7[0-9]7|aircraft|airplane|livery|tail|apron|runway|airlines?_/i;

/**
 * The lounge's free photo: one an admin set, else Wikipedia's when it really shows a lounge. Cards make
 * no Google calls (each would be billed); the lounge's own page adds Google's photo when there's none.
 * No airport fallback, so the page never shows the same airfield photo on several cards; LoungePhoto
 * draws a calm placeholder instead.
 */
export function useLoungePhoto(lounge: Lounge): { url: string; credit?: string; link?: string } | null {
  const airport = airportByCode(lounge.airport);
  const own = usePlacePhoto(`${lounge.name} ${airport?.city ?? ''}`);
  const free = lounge.photo ?? (own && !NOT_A_LOUNGE.test(decodeURIComponent(own.url)) ? own : null);
  return free;
}

/** The stock library a lounge with no photo of its own borrows from (stock-photos.ts STAND_IN). */
const STAND_IN_BY_KIND: Record<LoungeKind, string> = {
  centurion: 'lounge-bar',
  chase: 'lounge-bar',
  'capital-one': 'lounge-bar',
  premium: 'lounge-premium',
  business: 'lounge',
  'airline-club': 'lounge',
  independent: 'lounge',
};

/**
 * A card's picture: the lounge's own free photo, else a stock photo of a lounge like it (a bar for card
 * lounges, a dining room for first class), picked by its id so it stays put and neighbours differ. The
 * stock one is always tagged "Stock photo", never passed off as the lounge (the rule for stays too).
 */
export function useLoungeCardPhoto(lounge: Lounge): { url?: string; stock: StockPhoto | null } {
  const own = useLoungePhoto(lounge);
  const pool = useStandInPool(STAND_IN_BY_KIND[loungeKind(lounge)], !!own);
  const stock = !own && pool.length ? pickFor(lounge.id, pool) : null;
  return { url: own?.url ?? stock?.url, stock };
}

/** The photo, or a quiet tinted panel with a small lounge chair when there's none. */
export function LoungePhoto({ lounge, url, height }: { lounge: Lounge; url?: string; height: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.photo, { height, backgroundColor: theme.backgroundElement }]}>
      {url ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel={lounge.name} />
      ) : (
        <ThemedText style={styles.chair}>🛋️</ThemedText>
      )}
    </View>
  );
}

/**
 * A lounge card: the photo (with a green "You're in" tag when your wallet gets you in), then the name, one
 * short line (what kind of lounge, airport and terminal) and its icon row with the save button. `note`
 * adds a small grey word to that line, such as "Home".
 */
export function LoungeCard({ lounge, note, access }: { lounge: Lounge; note?: string; access?: LoungeAccess }) {
  const photo = useLoungeCardPhoto(lounge);
  const stats = useThingStats('lounge', lounge.id);
  const city = airportByCode(lounge.airport)?.city;
  return (
    <LookLink href={`/lounges/${lounge.id}`} look={{ kind: 'lounge', id: lounge.id, photo: photo.stock ? undefined : photo.url }}>
      <Pressable style={styles.card}>
        <View>
          <LoungePhoto lounge={lounge} url={photo.url} height={170} />
          {access?.yours ? (
            <View style={styles.inTag} pointerEvents="none">
              <ThemedText style={styles.inText}>✓ You&apos;re in</ThemedText>
            </View>
          ) : null}
          {photo.stock ? (
            <View style={styles.stockTag} pointerEvents="none">
              <ThemedText style={styles.stockText} numberOfLines={1}>
                Stock photo · {photo.stock.credit}
              </ThemedText>
            </View>
          ) : null}
          <AddToTripButton
            items={[
              {
                category: 'other',
                subtype: 'lounge',
                title: lounge.name,
                day: null,
                time: null,
                details: { location: `${lounge.airport}, ${lounge.terminal}`, loungeId: lounge.id, photoUrl: photo.stock ? undefined : photo.url },
              },
            ]}
            newTripTitle={`${city ?? lounge.airport} trip`}
          />
        </View>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {lounge.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[loungeDetails(lounge).kindLabel, `${lounge.airport} ${lounge.terminal}`, note].filter(Boolean).join(' · ')}
          </ThemedText>
          {access?.yours ? (
            <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
              With {access.yours}
              {access.condition ? `, ${access.condition}` : ''}
            </ThemedText>
          ) : null}
          <CardStats
            stats={stats}
            save={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: photo.stock ? undefined : photo.url }}
          />
        </View>
      </Pressable>
    </LookLink>
  );
}

/**
 * The same lounge as one compact line (Lounges → List): a small photo, the name, what and where it is, how
 * you get in (green when your wallet does, else who gets in) and its icon row. Opens the lounge page.
 */
export function LoungeRow({ lounge, note, access }: { lounge: Lounge; note?: string; access?: LoungeAccess }) {
  const theme = useTheme();
  const photo = useLoungeCardPhoto(lounge);
  const stats = useThingStats('lounge', lounge.id);
  return (
    <Link href={`/lounges/${lounge.id}`} asChild>
      <Pressable style={StyleSheet.flatten([styles.row, { borderBottomColor: theme.backgroundSelected }])}>
        <View style={styles.thumb}>
          <LoungePhoto lounge={lounge} url={photo.url} height={84} />
          {access?.yours ? (
            <View style={styles.rowTick} pointerEvents="none">
              <ThemedText style={styles.inText}>✓</ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.rowText}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {lounge.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[loungeDetails(lounge).kindLabel, `${lounge.airport} ${lounge.terminal}`, note].filter(Boolean).join(' · ')}
          </ThemedText>
          {access?.yours ? (
            <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
              You&apos;re in with {access.yours}
              {access.condition ? `, ${access.condition}` : ''}
            </ThemedText>
          ) : access?.rules ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
              Who gets in: {access.rules}
            </ThemedText>
          ) : null}
          <CardStats
            stats={stats}
            save={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: photo.stock ? undefined : photo.url }}
          />
        </View>
      </Pressable>
    </Link>
  );
}

/** A titled, sideways-scrolling row of lounge cards (see Shelf). Hidden when empty. */
export function LoungeShelf({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode[] }) {
  return (
    <Shelf title={title} hint={hint}>
      {children}
    </Shelf>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, paddingHorizontal: Spacing.one, borderBottomWidth: StyleSheet.hairlineWidth },
  thumb: { width: 104 },
  rowTick: { position: 'absolute', top: 6, left: 6, backgroundColor: Accent, borderRadius: 999, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  photo: { borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  chair: { fontSize: 28, lineHeight: 34, opacity: 0.45 },
  inTag: { position: 'absolute', top: 10, left: 10, backgroundColor: Accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  inText: { color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  stockTag: { position: 'absolute', bottom: 8, left: 8, maxWidth: '80%', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  stockText: { color: '#fff', fontSize: 10, lineHeight: 14 },
});
