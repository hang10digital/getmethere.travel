import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { placeCase } from '@/lib/alert-match';
import { ago, markRead, useNotifications, type AppNotification, type NoteFare, type NotificationKind } from '@/lib/notifications';

import { LineIcon, type LineIconName } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

/**
 * The 🔔 in the top bar with the number of unread notifications. Opens a dropdown of the latest few (a sheet
 * from the bottom on phones) with Mark all read and See all → /notifications. Signed-in only.
 */
export function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 600;
  const { list, unread } = useNotifications(userId);
  const [open, setOpen] = useState(false);
  const swipe = useSwipeDown(() => setOpen(false), phone);
  const [top, setTop] = useState(56);
  const [right, setRight] = useState<number>(Spacing.four);
  const anchor = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const show = () =>
    anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      setTop(y + h + 8);
      setRight(Math.max(Spacing.three, width - (x + w) - 40));
      setOpen(true);
    });
  const go = (href: string) => {
    setOpen(false);
    router.push(href as never);
  };
  const latest = (list ?? []).slice(0, 6);

  return (
    <View ref={anchor} collapsable={false}>
      <Pressable
        onPress={show}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        {...({ title: 'Notifications' } as object)}>
        <ThemedText style={styles.bell}>🔔</ThemedText>
        {unread ? (
          <View style={[styles.count, { borderColor: theme.backgroundElement }]}>
            <ThemedText style={styles.countText}>{unread > 9 ? '9+' : unread}</ThemedText>
          </View>
        ) : null}
      </Pressable>
      <Modal visible={open} transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={() => setOpen(false)} accessibilityLabel="Close notifications">
          <Pressable
            ref={swipe}
            onPress={() => {}}
            style={[
              styles.panel,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              phone ? styles.sheet : { position: 'absolute', top, right, width: 380 },
            ]}>
            {phone ? <SheetGrab onClose={() => setOpen(false)} /> : null}
            <View style={styles.head}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Notifications
              </ThemedText>
              {unread ? (
                <Pressable onPress={() => void markRead()} hitSlop={8}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    Mark all read
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
            <ScrollView style={{ maxHeight: phone ? 460 : 520 }}>
              {list === null ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
                  Loading…
                </ThemedText>
              ) : latest.length ? (
                latest.map((n, i) => <NotificationRow key={n.id} note={n} compact shade={i % 2 === 1} onGo={go} />)
              ) : (
                <EmptyNotes onGo={go} />
              )}
            </ScrollView>
            <View style={[styles.foot, { borderColor: theme.backgroundSelected }]}>
              <Pressable onPress={() => go('/notifications')} hitSlop={6}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  See all
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => go('/alerts')} hitSlop={6}>
                <ThemedText type="small" themeColor="textSecondary">
                  Alerts
                </ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function EmptyNotes({ onGo }: { onGo: (href: string) => void }) {
  return (
    <View style={styles.empty}>
      <ThemedText type="small" themeColor="textSecondary">
        Nothing yet. Fare alert matches, lower prices on your bookings, trip invites, replies to you and to-dos you&apos;re given show up here.
      </ThemedText>
      <Pressable onPress={() => onGo('/alerts')} hitSlop={6}>
        <ThemedText type="small" style={{ color: Accent }}>
          Set up a fare alert
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** A line icon per kind, drawn in a small tinted circle (no emoji: they read as clip art at this size). */
const ICONS: Record<NotificationKind, LineIconName> = {
  fare_alert: 'tag',
  points_alert: 'wallet',
  test: 'bell',
  trip_invite: 'mail',
  comment_reply: 'chat',
  message: 'chat',
  todo: 'clipboardCheck',
  friend_request: 'userPlus',
  friend_accepted: 'users',
  flight: 'plane',
  flight_follow: 'planeLanding',
  flight_share: 'share',
  price_drop: 'trendingDown',
  entry: 'globe',
  document: 'fileText',
  data_fix: 'check',
  qa_answer: 'chat',
  qa_hidden: 'flag',
  trip_check: 'clipboardCheck',
  points_watch: 'wallet',
  email_import: 'mail',
};

/** One colour per kind of notification: price things teal, points purple, people blue, replies indigo, to-dos amber, flights sky, problems red. */
const HUES = {
  price: { fg: '#0E9F8B', bg: '#DDF3EF', fgD: '#4FD1BC', bgD: '#12332E' },
  points: { fg: '#7C3AED', bg: '#EBE2FD', fgD: '#B496F8', bgD: '#2A1F47' },
  people: { fg: '#2563EB', bg: '#DEE9FE', fgD: '#7FAEFB', bgD: '#16284A' },
  reply: { fg: '#DB2777', bg: '#FCE1EE', fgD: '#F58FBE', bgD: '#4A1B33' },
  todo: { fg: '#C2610C', bg: '#FDE9D3', fgD: '#F6AA64', bgD: '#4A2D12' },
  flight: { fg: '#0284C7', bg: '#D9EFFB', fgD: '#6CC4EE', bgD: '#12354A' },
  alert: { fg: '#DC2626', bg: '#FDE0E0', fgD: '#F58A8A', bgD: '#4A1C1C' },
  doc: { fg: '#475569', bg: '#E3E8EF', fgD: '#A7B4C6', bgD: '#27303D' },
};
const KIND_HUE: Record<NotificationKind, keyof typeof HUES> = {
  fare_alert: 'price',
  price_drop: 'price',
  points_alert: 'points',
  test: 'doc',
  trip_invite: 'people',
  friend_request: 'people',
  friend_accepted: 'people',
  comment_reply: 'reply',
  message: 'reply',
  qa_answer: 'reply',
  todo: 'todo',
  flight: 'flight',
  flight_follow: 'flight',
  flight_share: 'flight',
  entry: 'doc',
  document: 'doc',
  data_fix: 'price',
  qa_hidden: 'alert',
  trip_check: 'todo',
  points_watch: 'points',
  email_import: 'doc',
};

/** Places people typed in lower case ("SAN → europe") shown the way they'd write them. */
function tidy(n: AppNotification): { title: string; route: string | null } {
  const route = n.data.route ? n.data.route.split(' → ').map(placeCase).join(' → ') : null;
  const to = n.data.route?.split(' → ')[1];
  const title = to && to !== placeCase(to) ? n.title.split(` ${to} `).join(` ${placeCase(to)} `) : n.title;
  return { title, route };
}

/**
 * One notification on a single line where it can: icon, title, the alert's route and how long ago. Alerts show
 * their fares as small tiles side by side (one line each on phones and in the dropdown), tap one to book.
 */
export function NotificationRow({ note: n, compact, shade, onGo }: { note: AppNotification; compact?: boolean; /** Every other row on the page gets a light grey band, so one alert reads apart from the next. */ shade?: boolean; onGo: (href: string) => void }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const hue = HUES[KIND_HUE[n.kind] ?? 'doc'];
  const iconFg = dark ? hue.fgD : hue.fg;
  const iconBg = dark ? hue.bgD : hue.bg;
  const { width } = useWindowDimensions();
  const narrow = compact || width < 640;
  const fares = n.data.fares ?? [];
  const showFares = fares.length > 0;
  const { title, route } = tidy(n);
  // A fare alert opens its own results page (every fare it found), not the alert's settings. Older notes saved
  // href '/alerts', so go by the alert id.
  const results = n.data.alertId && (n.kind === 'fare_alert' || n.kind === 'points_alert' || n.kind === 'test') ? `/alerts/${n.data.alertId}` : null;
  const open = () => {
    void markRead([n.id]);
    const to = results ?? n.href;
    if (to) onGo(to);
  };
  // "18 fares to Europe from $687" keeps the cheapest 3; the rest are a tap away.
  const total = n.data.total ?? Number(/^(\d+) fares/.exec(n.title)?.[1] ?? fares.length);
  const shownFares = compact ? Math.min(2, fares.length) : fares.length;
  const more = results && total > shownFares ? total - shownFares : 0;
  const book = (f: NoteFare) => {
    void markRead([n.id]);
    openPartner(f.link, 'flights');
  };
  const sub = showFares ? (route ? `${n.data.test ? 'Test · ' : ''}${route}` : null) : n.body;
  return (
    <View style={[styles.row, narrow && !compact ? styles.rowPhone : null, { borderColor: theme.backgroundSelected }, shade ? { backgroundColor: theme.backgroundElement } : null]}>
      <Pressable onPress={open} style={[styles.rowMain, narrow && { alignItems: 'flex-start' }]} accessibilityRole="link" accessibilityLabel={`${n.readAt ? '' : 'Unread. '}${title}`}>
        <View style={[styles.icon, { backgroundColor: iconBg, opacity: n.readAt ? 0.75 : 1 }]}>
          <LineIcon name={ICONS[n.kind] ?? 'bell'} color={iconFg} size={16} />
        </View>
        <View style={styles.text}>
          {narrow ? (
            <View style={styles.titleLine}>
              <ThemedText type="smallBold" numberOfLines={2} style={{ flex: 1 }}>
                {title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.when}>
                {ago(n.createdAt)}
              </ThemedText>
              <View style={[styles.dot, { marginTop: 6 }, n.readAt ? { backgroundColor: 'transparent' } : null]} />
            </View>
          ) : (
            <ThemedText type="small" numberOfLines={1}>
              <ThemedText type="smallBold">{title}</ThemedText>
              {sub && showFares ? <ThemedText type="small" themeColor="textSecondary">{`   ${sub}`}</ThemedText> : null}
            </ThemedText>
          )}
          {sub && (narrow || !showFares) ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.sub} numberOfLines={narrow ? 2 : 1}>
              {sub}
            </ThemedText>
          ) : null}
        </View>
        {narrow ? null : (
          <>
            <ThemedText type="small" themeColor="textSecondary" style={styles.when}>
              {ago(n.createdAt)}
            </ThemedText>
            <View style={[styles.dot, n.readAt ? { backgroundColor: 'transparent' } : null]} />
          </>
        )}
      </Pressable>
      {n.kind === 'price_drop' && n.data.link ? (
        <Pressable
          onPress={() => {
            void markRead([n.id]);
            openPartner(n.data.link!, n.data.watch === 'stay' ? 'hotels' : 'flights');
          }}
          accessibilityRole="link"
          hitSlop={6}
          style={narrow ? null : styles.indent}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            See the lower price →
          </ThemedText>
        </Pressable>
      ) : null}
      {showFares ? (
        narrow ? (
          <View>
            {(compact ? fares.slice(0, 2) : fares).map((f, i) => (
              <FareLine key={`${f.to}-${f.depart}`} fare={f} first={i === 0} onPress={() => book(f)} />
            ))}
            {more ? <SeeAll count={total} onPress={open} compact={compact} /> : null}
          </View>
        ) : (
          <>
            <View style={[styles.indent, styles.tiles]}>
              {fares.map((f) => (
                <FareTile key={`${f.to}-${f.depart}`} fare={f} shade={shade} onPress={() => book(f)} />
              ))}
            </View>
            {more ? (
              <View style={styles.indent}>
                <SeeAll count={total} onPress={open} />
              </View>
            ) : null}
          </>
        )
      ) : null}
    </View>
  );
}

/** "See all 18 fares →": opens the alert's results page. */
function SeeAll({ count, onPress, compact }: { count: number; onPress: () => void; compact?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={6} style={compact ? styles.more : styles.seeAll}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
        {`See all ${count} fares →`}
      </ThemedText>
    </Pressable>
  );
}

const stopsText = (n: number) => (n ? `${n} stop${n > 1 ? 's' : ''}` : 'Nonstop');
const fareLabel = (f: NoteFare) => `${f.toCity}, ${money(f.price)}, ${f.dates}. See this fare`;

function Price({ fare: f }: { fare: NoteFare }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      {f.usual && f.usual > f.price ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.was}>
          {money(f.usual)}
        </ThemedText>
      ) : null}
      <ThemedText type="smallBold" style={{ color: Accent }}>
        {money(f.price)}
      </ThemedText>
    </View>
  );
}

/** Desktop: a fare as a small tile, up to three across. */
function FareTile({ fare: f, shade, onPress }: { fare: NoteFare; shade?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={fareLabel(f)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.tile,
        { backgroundColor: pressed || hovered ? AccentTint : shade ? theme.background : theme.backgroundElement },
      ]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {f.toCity}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.meta} numberOfLines={1}>
          {`${f.dates} · ${stopsText(f.stops)} · ${f.airline}`}
        </ThemedText>
      </View>
      <Price fare={f} />
    </Pressable>
  );
}

/** Phones and the dropdown: a fare on one line. */
function FareLine({ fare: f, first, onPress }: { fare: NoteFare; first: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={fareLabel(f)}
      style={({ pressed }) => [styles.line, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }, pressed && { backgroundColor: AccentTint }]}>
      <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
        {f.toCity}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={[styles.meta, { flex: 1 }]} numberOfLines={1}>
        {`${f.dates} · ${stopsText(f.stops)}`}
      </ThemedText>
      <Price fare={f} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: { fontSize: 18, lineHeight: 22 },
  count: { position: 'absolute', top: -6, right: -9, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  countText: { color: '#ffffff', fontSize: 9, lineHeight: 11, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'transparent' },
  backdropPhone: { justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  sheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: Spacing.three },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, borderTopWidth: StyleSheet.hairlineWidth },
  empty: { padding: Spacing.three, gap: Spacing.two },
  row: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 6 },
  // Phones (page, not the dropdown): a little more room above and below each alert.
  rowPhone: { paddingVertical: Spacing.three },
  rowMain: { flexDirection: 'row', gap: Spacing.two + 2, alignItems: 'center' },
  icon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 1 },
  sub: { fontSize: 13 },
  when: { fontSize: 12 },
  titleLine: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent },
  indent: { marginLeft: 40 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { flexGrow: 1, flexShrink: 1, flexBasis: 240, maxWidth: 380, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 10, paddingHorizontal: Spacing.two + 2, paddingVertical: 6 },
  meta: { fontSize: 12 },
  was: { fontSize: 12, textDecorationLine: 'line-through' },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 7 },
  more: { paddingTop: 4, paddingBottom: 4 },
  seeAll: { paddingTop: 6, alignSelf: 'flex-start' },
});
