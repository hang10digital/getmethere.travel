import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { askInBubble } from '@/lib/ask-bubble';
import { groupHits, searchLocal, searchRemote, type SearchHit, type SearchKind } from '@/lib/site-search';
import { selectCurrentUser, useStore } from '@/lib/store';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';

const KIND_ICONS: Record<SearchKind, LineIconName> = {
  city: 'pin',
  country: 'globe',
  place: 'tag',
  shortcut: 'route',
  airport: 'plane',
  airline: 'plane',
  hotel: 'bed',
  rewards: 'gift',
  article: 'lightbulb',
  tool: 'sliders',
};

const TRY = ['Lisbon', 'Japan', 'SFO', 'Hyatt', 'Jet lag', 'Delta'];

/** The 🔍 in the site header. Opens the search; ⌘K / Ctrl+K does too, on the web. */
export function SiteSearchButton() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search the site"
        {...({ title: 'Search (⌘K)' } as object)}
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={styles.button}>
        <LineIcon name="search" color={theme.text} size={20} />
      </Pressable>
      {open ? <SiteSearch onClose={() => setOpen(false)} /> : null}
    </>
  );
}

type Row = { hit: SearchHit } | { ask: string };

/**
 * One search box over the whole site, results grouped (cities, places, airports, airlines, hotel brands,
 * rewards programs, guides, tools), with Ask AI as the last row. A centred panel on wide screens, the
 * full screen on phones. Arrow keys and Enter work on the web.
 */
function SiteSearch({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const { width } = useWindowDimensions();
  const phone = width < 640;
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<{ q: string; hits: SearchHit[] }>({ q: '', hits: [] });
  const [loading, setLoading] = useState(false);
  const [pick, setPick] = useState(0);

  const typed = q.trim();
  useEffect(() => {
    if (typed.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      setLoading(true);
      void searchRemote(typed).then((hits) => {
        if (!live) return;
        setRemote({ q: typed, hits });
        setLoading(false);
      });
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [typed]);

  const local = useMemo(() => searchLocal(typed), [typed]);
  // Database hits stay until the next answer comes, so the list doesn't flicker while you type.
  const groups = useMemo(() => (typed.length < 2 ? [] : groupHits([...local, ...(remote.q ? remote.hits : [])])), [typed, local, remote]);
  const rows: Row[] = useMemo(() => [...groups.flatMap((g) => g.hits.map((hit) => ({ hit }))), ...(typed.length >= 2 ? [{ ask: typed }] : [])], [groups, typed]);
  // Each group's first row number, for keyboard picking.
  const starts = groups.map((_, gi) => groups.slice(0, gi).reduce((n, g) => n + g.hits.length, 0));
  const current = Math.min(pick, Math.max(0, rows.length - 1));

  const go = (row: Row) => {
    onClose();
    if ('ask' in row) {
      if (user) askInBubble(row.ask);
      else router.push({ pathname: '/ask', params: { q: row.ask } });
    } else router.push(row.hit.href as Href);
  };

  const onKey = (e: { nativeEvent: { key: string }; preventDefault?: () => void }) => {
    const k = e.nativeEvent.key;
    if (k === 'Escape') onClose();
    else if (k === 'ArrowDown') {
      e.preventDefault?.();
      setPick((p) => Math.min(rows.length - 1, p + 1));
    } else if (k === 'ArrowUp') {
      e.preventDefault?.();
      setPick((p) => Math.max(0, p - 1));
    }
  };

  const rowView = (row: Row, i: number) => {
    const on = i === current && Platform.OS === 'web' && !phone;
    const ask = 'ask' in row;
    return (
      <Pressable
        key={ask ? 'ask' : `${row.hit.kind}:${row.hit.title}:${i}`}
        accessibilityRole="link"
        onPress={() => go(row)}
        onHoverIn={() => setPick(i)}
        style={[styles.row, on && { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.icon, { backgroundColor: ask ? `${Accent}1A` : theme.backgroundElement }]}>
          {ask ? (
            <ThemedText style={styles.emoji}>✨</ThemedText>
          ) : row.hit.icon ? (
            <ThemedText style={styles.emoji}>{row.hit.icon}</ThemedText>
          ) : (
            <LineIcon name={KIND_ICONS[row.hit.kind]} color={theme.textSecondary} size={18} />
          )}
        </View>
        <View style={styles.rowText}>
          <ThemedText type="smallBold" numberOfLines={1} style={ask ? { color: Accent } : undefined}>
            {ask ? `Ask AI: “${row.ask}”` : row.hit.title}
          </ThemedText>
          {ask ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              Get an answer from our travel assistant
            </ThemedText>
          ) : row.hit.note ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {row.hit.note}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={onClose} accessibilityLabel="Close search">
        <Pressable
          onPress={(e) => e.stopPropagation?.()}
          style={[styles.panel, phone ? styles.panelPhone : styles.panelWide, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}
          {...({ role: 'dialog', 'aria-label': 'Search' } as object)}>
          <View style={[styles.bar, { borderBottomColor: theme.backgroundSelected }]}>
            <LineIcon name="search" color={theme.textSecondary} size={20} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={(t) => {
                setQ(t);
                setPick(0);
              }}
              onKeyPress={onKey as never}
              onSubmitEditing={() => rows[current] && go(rows[current])}
              placeholder="Search cities, places, airports, airlines, guides…"
              placeholderTextColor={theme.textSecondary}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              accessibilityLabel="Search the site"
              style={[styles.input, { color: theme.text }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Close search" onPress={onClose} hitSlop={8} style={styles.close}>
              {phone ? (
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Cancel
                </ThemedText>
              ) : (
                <ThemedText type="small" themeColor="textSecondary" style={[styles.kbd, { borderColor: theme.backgroundSelected }]}>
                  Esc
                </ThemedText>
              )}
            </Pressable>
          </View>
          <ScrollView style={phone ? styles.listPhone : styles.list} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.listInner}>
            {typed.length < 2 ? (
              <View style={styles.empty}>
                <ThemedText type="small" themeColor="textSecondary">
                  Try
                </ThemedText>
                <View style={styles.tryRow}>
                  {TRY.map((t) => (
                    <Pressable key={t} onPress={() => setQ(t)} style={[styles.tryChip, { borderColor: theme.backgroundSelected }]}>
                      <ThemedText type="small">{t}</ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <>
                {groups.map((g, gi) => (
                  <View key={g.kind} style={styles.group}>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.groupTitle}>
                      {g.title}
                    </ThemedText>
                    {g.hits.map((hit, j) => rowView({ hit }, starts[gi] + j))}
                  </View>
                ))}
                {!groups.length ? (
                  <ThemedText type="small" themeColor="textSecondary" style={styles.none}>
                    {loading ? 'Searching…' : `Nothing on the site matches “${typed}” yet.`}
                  </ThemedText>
                ) : null}
                <View style={[styles.group, groups.length ? { borderTopWidth: 1, borderTopColor: theme.backgroundSelected, paddingTop: Spacing.two } : null]}>
                  {rowView({ ask: typed }, rows.length - 1)}
                </View>
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: { padding: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', paddingTop: 72, paddingHorizontal: Spacing.three },
  backdropPhone: { paddingTop: 0, paddingHorizontal: 0, backgroundColor: 'transparent' },
  panel: { width: '100%', overflow: 'hidden' },
  panelWide: { maxWidth: 640, borderRadius: 16, borderWidth: 1, boxShadow: '0 16px 48px rgba(0,0,0,0.22)' } as object,
  panelPhone: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, borderBottomWidth: 1 },
  input: { flex: 1, minWidth: 0, fontSize: 17, paddingVertical: Spacing.three },
  close: { paddingLeft: Spacing.one },
  kbd: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, fontSize: 12, lineHeight: 18 },
  list: { maxHeight: 520 },
  listPhone: { flex: 1 },
  listInner: { paddingVertical: Spacing.two },
  group: { paddingHorizontal: Spacing.two, marginBottom: Spacing.one },
  groupTitle: { paddingHorizontal: Spacing.two, paddingTop: Spacing.two, paddingBottom: Spacing.one, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, paddingHorizontal: Spacing.two, borderRadius: Radius.control },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 18, lineHeight: 22 },
  rowText: { flex: 1, minWidth: 0 },
  empty: { padding: Spacing.three, gap: Spacing.two },
  tryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tryChip: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  none: { padding: Spacing.three },
});
