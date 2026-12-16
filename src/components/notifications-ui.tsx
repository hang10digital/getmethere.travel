import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { ago, iconOf, markRead, useNotifications, type AppNotification, type NoteFare } from '@/lib/notifications';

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
            onPress={() => {}}
            style={[
              styles.panel,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              phone ? styles.sheet : { position: 'absolute', top, right, width: 380 },
            ]}>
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
                latest.map((n) => <NotificationRow key={n.id} note={n} compact onGo={go} />)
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
              <Pressable onPress={() => go('/settings/notifications')} hitSlop={6}>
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
      <Pressable onPress={() => onGo('/settings/notifications')} hitSlop={6}>
        <ThemedText type="small" style={{ color: Accent }}>
          Set up a fare alert
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** One notification: icon, title, a line, how long ago, and for alerts the fares themselves (tap to book). */
export function NotificationRow({ note: n, compact, onGo }: { note: AppNotification; compact?: boolean; onGo: (href: string) => void }) {
  const theme = useTheme();
  const fares = n.data.fares ?? [];
  const showFares = fares.length > 0;
  const open = () => {
    void markRead([n.id]);
    if (n.href) onGo(n.href);
  };
  return (
    <View style={[styles.row, !n.readAt && { backgroundColor: `${Accent}0F` }, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={open} style={styles.rowMain} accessibilityRole="link" accessibilityLabel={`${n.readAt ? '' : 'Unread. '}${n.title}`}>
        <ThemedText style={styles.icon}>{iconOf(n.kind)}</ThemedText>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.titleLine}>
            <ThemedText type="smallBold" style={{ flex: 1 }} numberOfLines={compact ? 2 : undefined}>
              {n.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.when}>
              {ago(n.createdAt)}
            </ThemedText>
          </View>
          {n.body && !showFares ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={compact ? 2 : undefined}>
              {n.body}
            </ThemedText>
          ) : null}
          {showFares && n.data.route ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
              {`${n.data.test ? 'Test · ' : ''}Your alert ${n.data.route}`}
            </ThemedText>
          ) : null}
        </View>
        {!n.readAt ? <View style={styles.dot} /> : null}
      </Pressable>
      {n.kind === 'price_drop' && n.data.link ? (
        <Pressable
          onPress={() => {
            void markRead([n.id]);
            openPartner(n.data.link!, n.data.watch === 'stay' ? 'hotels' : 'flights');
          }}
          accessibilityRole="link"
          hitSlop={6}
          style={{ paddingLeft: 36 }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            See the lower price →
          </ThemedText>
        </Pressable>
      ) : null}
      {showFares ? (
        <View style={styles.fares}>
          {(compact ? fares.slice(0, 2) : fares).map((f) => (
            <FareLine
              key={`${f.to}-${f.depart}`}
              fare={f}
              onPress={() => {
                void markRead([n.id]);
                openPartner(f.link, 'flights');
              }}
            />
          ))}
          {compact && fares.length > 2 ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {`+${fares.length - 2} more`}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function FareLine({ fare: f, onPress }: { fare: NoteFare; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${f.toCity}, ${money(f.price)}, ${f.dates}. See this fare`}
      style={({ pressed }) => [styles.fare, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? AccentTint : theme.background }]}>
      <View style={{ flex: 1, gap: 1 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {f.toCity}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }} numberOfLines={1}>
          {`${f.dates} · ${f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''}` : 'Nonstop'} · ${f.airline}`}
        </ThemedText>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 1 }}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {money(f.price)}
        </ThemedText>
        {f.usual && f.usual > f.price ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, textDecorationLine: 'line-through' }}>
            {money(f.usual)}
          </ThemedText>
        ) : null}
      </View>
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
  row: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, gap: Spacing.two },
  rowMain: { flexDirection: 'row', gap: Spacing.two + 2, alignItems: 'flex-start' },
  icon: { fontSize: 20, lineHeight: 24, width: 26, textAlign: 'center' },
  titleLine: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  when: { fontSize: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent, marginTop: 7 },
  fares: { gap: 6, paddingLeft: 36 },
  fare: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.two },
});
