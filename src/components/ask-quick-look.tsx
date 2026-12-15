import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeartButton } from '@/components/heart-button';
import { LineIcon } from '@/components/line-icon';
import { Photo } from '@/components/place-card';
import { PlaceInfoSheet } from '@/components/place-info-sheet';
import { ResourcePreview } from '@/components/resource-sheet';
import { asItem } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { openTripPicker } from '@/components/trip-picker';
import { pickTripFor } from '@/components/trip-save';
import { Button } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { copyTrip, PlanLimitError } from '@/lib/api';
import { askCardPath, type AskCard } from '@/lib/ask-cards';
import { guideHeartKey } from '@/lib/hearts';
import { askToJoin } from '@/lib/join-prompt';
import { standInFor } from '@/lib/stock-photos';
import { selectCurrentUser, useStore } from '@/lib/store';
import type { TripResource } from '@/lib/trip-resources';
import type { Category, ItineraryItem } from '@/lib/types';

/** The cards a quick look can show: the ones with a page of their own (or a ticket link). */
export type LookCard = Extract<AskCard, { kind: 'trip' | 'place' | 'experience' | 'guide' | 'airport' }>;

const SIDE_W = 460;
/** The Ask AI side panel's width (ask-bubble.tsx): a quick look from the panel opens beside it. */
const PANEL_W = 420;

const KICKER: Record<LookCard['kind'], string> = { trip: 'Trip', place: 'Place', experience: 'Tickets', guide: 'Travel guide', airport: 'Airport' };

const resourceOf = (kind: TripResource['kind'], key: string, name: string, location?: string): TripResource => ({
  tripId: '',
  kind,
  key,
  name,
  location,
  addedBy: '',
  createdAt: '',
});

/**
 * A quick look at a card under an Ask AI answer, without leaving the chat: a side sheet on wide screens
 * (beside the Ask AI panel when opened from it), a bottom sheet on phones. ‹ › steps through the
 * answer's other cards. Trips and guides list their places, places show their facts and votes.
 */
export function AskQuickLook({ cards, index, onIndex, onClose, beside }: { cards: LookCard[]; index: number; onIndex: (i: number) => void; onClose: () => void; beside?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const phone = width < 760;
  const card = cards[index];
  const count = cards.length;
  const step = (dir: 1 | -1) => onIndex((index + dir + count) % count);

  // Arrow keys step through the cards, Escape closes (web).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (count > 1 && e.key === 'ArrowRight') onIndex((index + 1) % count);
      else if (count > 1 && e.key === 'ArrowLeft') onIndex((index - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, count, onIndex, onClose]);

  if (!card) return null;
  const path = askCardPath(card);
  const openFull = () => {
    onClose();
    if (path) router.push(path as Href);
  };
  // Beside the panel only when both fit; otherwise over it.
  const right = beside && width >= PANEL_W + SIDE_W + 120 ? PANEL_W : 0;

  const navButton = (dir: 1 | -1) => (
    <Pressable
      onPress={() => step(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Previous card' : 'Next card'}
      hitSlop={6}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.navButton, { borderColor: theme.backgroundSelected }, hovered && { borderColor: Accent }]}>
      <LineIcon name={dir < 0 ? 'chevronLeft' : 'chevronRight'} color={theme.text} size={16} />
    </Pressable>
  );

  const head = (
    <View style={[styles.head, { borderBottomColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" style={styles.headKicker} numberOfLines={1}>
        {KICKER[card.kind]}
      </ThemedText>
      {count > 1 ? (
        <View style={styles.nav}>
          {navButton(-1)}
          <ThemedText type="small" themeColor="textSecondary" style={{ minWidth: 44, textAlign: 'center' }}>
            {index + 1} of {count}
          </ThemedText>
          {navButton(1)}
        </View>
      ) : null}
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={styles.close}>
        <LineIcon name="x" color={theme.text} size={18} />
      </Pressable>
    </View>
  );

  const foot = (
    <View style={[styles.foot, { borderTopColor: theme.backgroundSelected, paddingBottom: Spacing.three + (phone ? insets.bottom : 0) }]}>
      <Actions card={card} onOpenFull={path ? openFull : undefined} onClose={onClose} />
    </View>
  );

  const frame = (
    <>
      {head}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: Spacing.three, gap: Spacing.three }}>
        <Body key={`${card.kind}-${index}`} card={card} />
      </ScrollView>
      {foot}
    </>
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      {phone ? (
        <View style={styles.phoneWrap} pointerEvents="box-none">
          <View style={[styles.sheet, { backgroundColor: theme.background }]} accessibilityViewIsModal>
            <View style={[styles.grabber, { backgroundColor: theme.backgroundSelected }]} />
            {frame}
          </View>
        </View>
      ) : (
        <View style={[styles.side, { right, backgroundColor: theme.background, borderLeftColor: theme.backgroundSelected }]} accessibilityViewIsModal>
          {frame}
        </View>
      )}
    </Modal>
  );
}

/** The card's own look: title and facts, then what's in it. */
function Body({ card }: { card: LookCard }) {
  if (card.kind === 'place') {
    const item: ItineraryItem = {
      id: `ask-${card.cityKey}/${card.slug}`,
      tripId: '',
      category: card.category as Category,
      subtype: card.subtype ?? 'other',
      title: card.name,
      day: null,
      time: null,
      details: { location: card.location ?? card.cityKey, photoUrl: card.photo },
      createdBy: '',
    };
    return <PlaceInfoSheet item={item} photoUrl={card.photo} onClose={() => {}} embedded />;
  }
  if (card.kind === 'trip') {
    const facts = [card.days ? `${card.days} ${card.days === 1 ? 'day' : 'days'}` : '', card.saves ? `${card.saves} ${card.saves === 1 ? 'save' : 'saves'}` : '', card.from ? `From ${card.from}` : ''].filter(Boolean);
    return (
      <>
        <Title title={card.title} sub={facts.join(' · ')} />
        {card.styles.length ? <Chips items={card.styles} /> : null}
        {card.places.length ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            Places: {card.places.join(', ')}
          </ThemedText>
        ) : null}
        <ResourcePreview resource={resourceOf('trip', card.id, card.title, card.destination)} />
      </>
    );
  }
  if (card.kind === 'guide') {
    return (
      <>
        <Banner colors={['#1d3b4a', '#0E9F8B']} icon="📖" />
        <Title title={card.title} />
        <ResourcePreview resource={resourceOf('guide', guideHeartKey(card.cityKey, card.areaKey), card.title, card.cityKey)} />
      </>
    );
  }
  if (card.kind === 'airport') {
    return (
      <>
        <Banner colors={['#20304a', '#3b6fa8']} icon="✈️" />
        <Title title={`${card.name} (${card.code})`} sub={card.place} />
        {card.toTown ? (
          <ThemedText type="small" style={{ lineHeight: 20 }}>
            {card.toTown}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          The full page has terminals, lounges, getting into town, parking and airport hotels.
        </ThemedText>
      </>
    );
  }
  return (
    <>
      <View style={styles.photo}>
        <Photo id={`exp:${card.url}`} icon="🎟️" height={200} standIn={standInFor('activity', 'tour', card.title)} now />
      </View>
      <Title title={card.title} sub={`${card.label} · by ${card.provider}`} />
      <ThemedText type="small" themeColor="textSecondary">
        Tickets are sold by {card.provider}. Prices, times and what&apos;s included are on their page.
      </ThemedText>
    </>
  );
}

function Actions({ card, onOpenFull, onClose }: { card: LookCard; onOpenFull?: () => void; onClose: () => void }) {
  const user = useStore(selectCurrentUser);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  let copy: (() => void) | null = null;
  let add: (() => void) | null = null;
  let save: ReactNode = null;
  let main: ReactNode = null;
  if (card.kind === 'trip') {
    add = () => pickTripFor({ kind: 'trip', key: card.id, name: card.title, location: card.destination, photoUrl: card.cover });
    // Same as Copy on Discover trip cards: a private copy of the whole trip (copy_trip checks plan caps).
    copy = async () => {
      if (!user) return askToJoin({ reason: 'copy', name: card.title, persist: { kind: 'copy-trip', tripId: card.id } });
      setCopying(true);
      setError(null);
      try {
        const id = await copyTrip(card.id);
        onClose();
        router.push(`/trips/${id}`);
      } catch (e) {
        if (e instanceof PlanLimitError) {
          onClose();
          router.push('/pricing');
        } else setError((e as Error).message);
      } finally {
        setCopying(false);
      }
    };
  } else if (card.kind === 'guide') {
    const key = guideHeartKey(card.cityKey, card.areaKey);
    add = () => pickTripFor({ kind: 'guide', key, name: card.title, location: card.cityKey });
    save = <HeartButton thing={{ kind: 'guide', key, name: card.title, location: card.cityKey }} look="text" withLabel />;
  } else if (card.kind === 'place') {
    const place = { title: card.name, category: card.category as 'stay' | 'activity', subtype: card.subtype ?? 'other', location: card.location ?? card.cityKey, photoUrl: card.photo };
    add = () => openTripPicker({ name: card.name, where: place.location, items: [asItem(place)] });
    save = (
      <HeartButton
        thing={{ kind: 'place', key: `${card.cityKey}/${card.slug}`, name: card.name, category: place.category, subtype: place.subtype, location: place.location, photoUrl: card.photo }}
        look="text"
        withLabel
      />
    );
  } else if (card.kind === 'experience') {
    main = <Button label="Get tickets ↗" onPress={() => openPartner(card.url)} />;
    add = () => openTripPicker({ name: card.title, where: card.city, items: [asItem({ title: card.title, category: 'activity', subtype: 'tour', location: card.city })] });
  }
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.actions}>
        {main}
        {add ? <Button label="Add to trip" icon="+" variant={main || card.kind === 'place' ? 'secondary' : 'primary'} onPress={add} /> : null}
        {copy ? <Button label={copying ? 'Copying…' : 'Copy trip'} icon="⧉" variant="secondary" disabled={copying} onPress={copy} accessibilityLabel="Copy this trip as your own" /> : null}
        {onOpenFull ? <Button label="Open full page" variant={add ? 'tertiary' : 'primary'} onPress={onOpenFull} style={{ alignSelf: 'center', marginLeft: Spacing.two }} /> : null}
        {save ? <View style={{ marginLeft: 'auto' }}>{save}</View> : null}
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: '#B42318' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Banner({ colors, icon, image }: { colors: [string, string]; icon: string; image?: string }) {
  return (
    <View style={[styles.photo, { height: 110 }]}>
      {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />}
      <ThemedText style={{ fontSize: 34, lineHeight: 40 }}>{icon}</ThemedText>
    </View>
  );
}

function Chips({ items }: { items: string[] }) {
  const theme = useTheme();
  return (
    <View style={styles.chips}>
      {items.slice(0, 5).map((s) => (
        <View key={s} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">{s}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 30, shadowOffset: { width: -6, height: 0 }, elevation: 12 };

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' },
  side: { position: 'absolute', top: 0, bottom: 0, width: SIDE_W, maxWidth: '100%', borderLeftWidth: StyleSheet.hairlineWidth, ...shadow },
  phoneWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', ...shadow },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, borderBottomWidth: StyleSheet.hairlineWidth },
  headKicker: { flex: 1, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 12 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  navButton: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  foot: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  photo: { borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
});
