import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportByCode, type Lounge } from '@/lib/lounges';
import { usePlacePhoto } from '@/lib/place-photos';

import { useThingStats } from './heart-button';
import { CardStats } from './card-stats';
import { AddToTripButton } from './save-to-trip';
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
 * A lounge card, kept quiet: the photo, then the name, one short line (airport and terminal) and its
 * icon row with the save button. `note` adds a small grey word to that line, such as "Home".
 */
export function LoungeCard({ lounge, note }: { lounge: Lounge; note?: string }) {
  const photo = useLoungePhoto(lounge);
  const stats = useThingStats('lounge', lounge.id);
  return (
    <Link href={`/lounges/${lounge.id}`} asChild>
      <Pressable style={styles.card}>
        <View>
          <LoungePhoto lounge={lounge} url={photo?.url} height={170} />
          <AddToTripButton
            items={[
              {
                category: 'other',
                subtype: 'lounge',
                title: lounge.name,
                day: null,
                time: null,
                details: { location: `${lounge.airport}, ${lounge.terminal}`, loungeId: lounge.id, photoUrl: photo?.url ?? lounge.photo?.url },
              },
            ]}
            newTripTitle={`${airportByCode(lounge.airport)?.city ?? lounge.airport} trip`}
          />
        </View>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {lounge.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[`${lounge.airport} · ${lounge.terminal}`, note].filter(Boolean).join(' · ')}
          </ThemedText>
          <CardStats stats={stats} save={{ kind: 'lounge', key: lounge.id, name: lounge.name, location: `${lounge.airport} · ${lounge.terminal}`, photoUrl: photo?.url }} />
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
  photo: { borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  chair: { fontSize: 28, lineHeight: 34, opacity: 0.45 },
});
