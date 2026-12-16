// MOCKUP ONLY: three takes on a simpler main navigation, switched with ?nav=a|b|c (remembered for the tab).
import { Link, router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useIsAdmin } from '@/lib/admin';
import { selectCurrentUser, useStore } from '@/lib/store';

import { AccountMenu } from './account-menu';
import { Avatar } from './avatar';
import { LineIcon, type LineIconName } from './line-icon';
import { NotificationBell } from './notifications-ui';
import { discoverSectionFor } from './section-bar';
import { SiteSearchButton } from './site-search';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export type NavMock = 'a' | 'b' | 'c';

export function navMock(): NavMock | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search).get('nav');
  if (q === 'a' || q === 'b' || q === 'c') sessionStorage.setItem('navMock', q);
  if (q === 'off') sessionStorage.removeItem('navMock');
  const v = sessionStorage.getItem('navMock');
  return v === 'a' || v === 'b' || v === 'c' ? v : null;
}

const SECTIONS: { key: string; label: string; href: string; icon: LineIconName; note: string }[] = [
  { key: 'world', label: 'World', href: '/world', icon: 'globe', note: 'Countries, cities, lists, sample days' },
  { key: 'flights', label: 'Flights', href: '/flights', icon: 'plane', note: 'Deals, search, airports, lounges' },
  { key: 'hotels', label: 'Hotels', href: '/hotels', icon: 'bed', note: 'Browse, prices, points stays' },
  { key: 'rewards', label: 'Rewards', href: '/rewards', icon: 'gift', note: 'Programs, cards, transfer bonuses' },
  { key: 'resources', label: 'Resources', href: '/resources', icon: 'lightbulb', note: 'How-tos, tools, news' },
];

function useActive() {
  const pathname = usePathname();
  const sec = discoverSectionFor(pathname);
  const trips = pathname.startsWith('/trips') || pathname.startsWith('/discover') || pathname === '/saved';
  return { trips, sec: sec === 'trips' ? null : sec, pathname };
}

const Brand = () => (
  <Link href="/" asChild>
    <Pressable>
      <ThemedText type="smallBold" style={{ fontSize: 18 }}>
        getmethere<ThemedText type="smallBold" style={{ color: Accent }}>.travel</ThemedText>
      </ThemedText>
    </Pressable>
  </Link>
);

function NewTripButton({ small }: { small?: boolean }) {
  return (
    <Pressable onPress={() => router.push('/trips/new')} style={[s.newBtn, small && { paddingHorizontal: 12 }]}>
      <LineIcon name="plus" color="#fff" size={16} />
      <ThemedText type="smallBold" style={{ color: '#fff' }}>
        New trip
      </ThemedText>
    </Pressable>
  );
}

/** Desktop and tablet header for the three takes; on phones, a slim top bar (the bottom tabs carry the rest). */
export function MockHeader({ v }: { v: NavMock }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const isAdmin = useIsAdmin(user?.id);
  const { width } = useWindowDimensions();
  const phone = width < 640;
  const { trips, sec } = useActive();
  const [tripsOpen, setTripsOpen] = useState(false);

  if (phone) {
    return (
      <View>
        <ThemedView type="backgroundElement" style={s.bar}>
          <View style={[s.inner, { paddingVertical: Spacing.two + 2 }]}>
            <Brand />
            <View style={s.tools}>
              <SiteSearchButton />
            </View>
          </View>
        </ThemedView>
        {/* B: in Explore, the five sections ride along as a sideways strip under the top bar. */}
        {v === 'b' && sec ? (
          <View style={[s.strip, { borderBottomColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            {SECTIONS.map((x) => {
              const on = x.key === sec;
              return (
                <Pressable key={x.key} onPress={() => router.push(x.href as never)} style={[s.stripChip, on && { backgroundColor: theme.text }]}>
                  <ThemedText type="small" style={{ fontWeight: on ? '700' : '500', color: on ? theme.background : theme.textSecondary, fontSize: 13 }}>
                    {x.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }

  const right = (
    <View style={s.tools}>
      <SiteSearchButton />
      {user ? <NotificationBell userId={user.id} /> : null}
      {user ? <AccountMenu user={user} isAdmin={!!isAdmin} supportUnread={0} /> : null}
    </View>
  );

  if (v === 'b') {
    // B: icon over label for every main item, Trips first and set apart, with New trip on the right.
    const item = (key: string, label: string, href: string, icon: LineIconName, on: boolean) => (
      <Pressable key={key} onPress={() => router.push(href as never)} style={[s.iconTab, on && s.iconTabOn]}>
        <LineIcon name={icon} color={on ? Accent : theme.textSecondary} size={21} />
        <ThemedText type={on ? 'smallBold' : 'small'} themeColor={on ? 'text' : 'textSecondary'} style={{ fontSize: 13, lineHeight: 16 }}>
          {label}
        </ThemedText>
      </Pressable>
    );
    return (
      <ThemedView type="backgroundElement" style={[s.bar, { borderBottomWidth: 1, borderBottomColor: theme.backgroundSelected }]}>
        <View style={[s.inner, { paddingVertical: 0, alignItems: 'stretch' }]}>
          <View style={{ justifyContent: 'center' }}>
            <Brand />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: Spacing.three, flex: 1, marginLeft: Spacing.five }}>
            {item('trips', 'Trips', '/trips', 'route', trips)}
            <View style={[s.vdiv, { backgroundColor: theme.backgroundSelected }]} />
            {SECTIONS.map((x) => item(x.key, x.label, x.href, x.icon, x.key === sec))}
          </View>
          <View style={[s.tools, { gap: Spacing.three }]}>
            <NewTripButton />
            {right}
          </View>
        </View>
      </ThemedView>
    );
  }

  if (v === 'c') {
    // C: Trips is a green button with a menu (your trips, New trip, Plan with AI); the research sections sit beside it as plain words.
    return (
      <ThemedView type="backgroundElement" style={[s.bar, { zIndex: 50 }]}>
        <View style={s.inner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.five, flex: 1 }}>
            <Brand />
            <View>
              <Pressable onPress={() => setTripsOpen((o) => !o)} style={[s.tripsPill, !trips && { backgroundColor: AccentTint }]}>
                <LineIcon name="route" color={trips ? '#fff' : Accent} size={17} />
                <ThemedText type="smallBold" style={{ color: trips ? '#fff' : Accent }}>
                  My trips
                </ThemedText>
                <ThemedText type="smallBold" style={{ color: trips ? '#fff' : Accent, fontSize: 10 }}>
                  ▼
                </ThemedText>
              </Pressable>
              {tripsOpen ? (
                <View style={[s.menu, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
                  {[
                    { l: 'Upcoming trips', n: 'Your next trips and plans', h: '/trips', i: 'calendar' as const },
                    { l: 'Past trips', n: 'Recaps and memories', h: '/trips', i: 'clock' as const },
                    { l: 'Saved', n: 'Places, guides, trips you saved', h: '/saved', i: 'bookmark' as const },
                    { l: 'Get inspired', n: 'Copy other travellers’ trips', h: '/discover', i: 'compass' as const },
                  ].map((m) => (
                    <Pressable key={m.l} onPress={() => (setTripsOpen(false), router.push(m.h as never))} style={s.menuRow}>
                      <LineIcon name={m.i} color={theme.textSecondary} size={18} />
                      <View>
                        <ThemedText type="smallBold">{m.l}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                          {m.n}
                        </ThemedText>
                      </View>
                    </Pressable>
                  ))}
                  <View style={{ height: 1, backgroundColor: theme.backgroundSelected, marginVertical: 6 }} />
                  <View style={{ flexDirection: 'row', gap: Spacing.two, padding: Spacing.two }}>
                    <NewTripButton small />
                    <Pressable onPress={() => router.push('/trips/ai')} style={[s.aiBtn, { borderColor: theme.backgroundSelected }]}>
                      <ThemedText type="smallBold">✨ Plan with AI</ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.four }}>
              {SECTIONS.map((x) => {
                const on = x.key === sec;
                return (
                  <Pressable key={x.key} onPress={() => router.push(x.href as never)}>
                    <ThemedText type="small" themeColor={on ? 'text' : 'textSecondary'} style={{ fontWeight: on ? '700' : '500', fontSize: 15 }}>
                      {x.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {right}
        </View>
      </ThemedView>
    );
  }

  // A: one bar of words, Trips first and bold, an accent line under where you are, New trip on the right.
  return (
    <ThemedView type="backgroundElement" style={[s.bar, { borderBottomWidth: 1, borderBottomColor: theme.backgroundSelected }]}>
      <View style={[s.inner, { paddingVertical: 0, alignItems: 'stretch' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: Spacing.four + 4, flex: 1 }}>
          <View style={{ justifyContent: 'center', marginRight: Spacing.three }}>
            <Brand />
          </View>
          {[{ key: 'trips', label: 'Trips', href: '/trips' }, ...SECTIONS].map((x, i) => {
            const on = x.key === 'trips' ? trips : x.key === sec;
            return (
              <Pressable key={x.key} onPress={() => router.push(x.href as never)} style={[s.wordTab, on && s.wordTabOn]}>
                <ThemedText
                  themeColor={on || i === 0 ? 'text' : 'textSecondary'}
                  style={{ fontSize: i === 0 ? 16 : 15, fontWeight: on || i === 0 ? '700' : '500' }}>
                  {x.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        <View style={[s.tools, { gap: Spacing.three, paddingVertical: Spacing.three }]}>
          <NewTripButton />
          {right}
        </View>
      </View>
    </ThemedView>
  );
}

/** Phones only: the bottom tab bar. A and B have a raised + in the middle; C has Ask AI there instead. */
export function MockTabBar({ v }: { v: NavMock }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const { width } = useWindowDimensions();
  const { trips, sec, pathname } = useActive();
  const [sheet, setSheet] = useState(false);
  if (width >= 640) return null;
  const explore = !!sec || sheet;
  const tab = (key: string, label: string, icon: React.ReactNode, on: boolean, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} style={s.bTab}>
      {icon}
      <ThemedText style={[s.bLabel, { color: on ? theme.text : theme.textSecondary, fontWeight: on ? '700' : '500' }]}>{label}</ThemedText>
    </Pressable>
  );
  const ic = (n: LineIconName, on: boolean) => <LineIcon name={n} color={on ? Accent : theme.textSecondary} size={23} />;
  return (
    <>
      {sheet && v !== 'b' ? (
        <View style={s.cover}>
          <Pressable style={s.backdrop} onPress={() => setSheet(false)} />
          <View style={[s.sheet, { backgroundColor: theme.background }]}>
            <View style={[s.grab, { backgroundColor: theme.backgroundSelected }]} />
            <ThemedText type="smallBold" style={{ fontSize: 18, marginBottom: Spacing.two }}>
              Explore
            </ThemedText>
            {SECTIONS.map((x) => (
              <Pressable key={x.key} onPress={() => (setSheet(false), router.push(x.href as never))} style={[s.sheetRow, { borderColor: theme.backgroundSelected }]}>
                <View style={[s.sheetIcon, { backgroundColor: AccentTint }]}>
                  <LineIcon name={x.icon} color={Accent} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {x.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {x.note}
                  </ThemedText>
                </View>
                <ThemedText themeColor="textSecondary">›</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <View style={[s.bBar, { backgroundColor: theme.background, borderTopColor: theme.backgroundSelected }]}>
        {tab('trips', 'Trips', ic('route', trips && !sheet), trips && !sheet, () => (setSheet(false), router.push('/trips')))}
        {tab('explore', 'Explore', ic('compass', explore), explore, () => (v === 'b' ? router.push('/world') : setSheet((o) => !o)))}
        {v === 'c' ? (
          tab('ai', 'Ask AI', ic('sparkles', pathname.startsWith('/ask')), pathname.startsWith('/ask'), () => router.push('/ask'))
        ) : (
          <Pressable key="new" onPress={() => router.push('/trips/new')} style={s.bTab}>
            <View style={s.plus}>
              <LineIcon name="plus" color="#fff" size={26} />
            </View>
          </Pressable>
        )}
        {tab('alerts', 'Alerts', ic('bell', pathname.startsWith('/notifications')), pathname.startsWith('/notifications'), () => router.push('/notifications'))}
        {tab(
          'me',
          'Profile',
          user ? (
            <View style={{ borderRadius: 14, borderWidth: pathname.startsWith('/profile') ? 2 : 0, borderColor: Accent }}>
              <Avatar user={user} size={24} />
            </View>
          ) : (
            ic('users', false)
          ),
          pathname.startsWith('/profile'),
          () => router.push('/profile'),
        )}
      </View>
    </>
  );
}

const fixed = 'fixed' as 'absolute';
const s = StyleSheet.create({
  bar: { width: '100%', alignItems: 'center' },
  inner: { width: '100%', maxWidth: WideContentWidth, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  tools: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Accent, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10 },
  aiBtn: { borderWidth: 1, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
  wordTab: { justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent', paddingTop: 3 },
  wordTabOn: { borderBottomColor: Accent },
  iconTab: { alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 12, paddingBottom: 10, paddingHorizontal: 6, minWidth: 62, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  iconTabOn: { borderBottomColor: Accent },
  vdiv: { width: 1, marginVertical: 16 },
  tripsPill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: Accent, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999 },
  menu: { position: 'absolute', top: 46, left: 0, width: 300, borderWidth: 1, borderRadius: 14, paddingVertical: 6, zIndex: 100, boxShadow: '0 12px 32px rgba(0,0,0,0.14)' } as object,
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: 9 },
  strip: { flexDirection: 'row', gap: 6, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderBottomWidth: 1, overflow: 'scroll' } as object,
  stripChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  bBar: { position: fixed, left: 0, right: 0, bottom: 0, height: 64, flexDirection: 'row', borderTopWidth: 1, zIndex: 45, paddingBottom: 4 },
  bTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  bLabel: { fontSize: 11, lineHeight: 14 },
  plus: { width: 48, height: 48, borderRadius: 24, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', marginTop: -18, boxShadow: '0 4px 12px rgba(14,159,139,0.4)' } as object,
  cover: { position: fixed, top: 0, left: 0, right: 0, bottom: 64, zIndex: 44, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: Spacing.four, paddingTop: Spacing.two, gap: 2 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: Spacing.three },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 10, borderTopWidth: 1 },
  sheetIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
