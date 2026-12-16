import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shortName } from '@/lib/profile';
import { PACKING_LIMIT, PackingError, STARTER_ITEMS, suggestPacking, useTripPacking, type PackingIdeas, type PackingItem } from '@/lib/trip-packing';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { TitledSheet } from './compare-sheet';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/** One tick-off row. `mine` rows can be ticked and removed; other people's lists are read-only. */
function Row({ item, can, onToggle, onRemove }: { item: PackingItem; can: boolean; onToggle: () => void; onRemove: () => void }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={can ? onToggle : undefined}
        disabled={!can}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.packed }}
        accessibilityLabel={item.title}
        style={styles.rowMain}>
        <View style={[styles.box, { borderColor: item.packed ? Accent : theme.textSecondary, backgroundColor: item.packed ? Accent : 'transparent' }]}>
          {item.packed ? <LineIcon name="check" color="#fff" size={12} /> : null}
        </View>
        <ThemedText type="small" style={{ flex: 1, textDecorationLine: item.packed ? 'line-through' : 'none', opacity: item.packed ? 0.55 : 1 }}>
          {item.title}
        </ThemedText>
      </Pressable>
      {can ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${item.title}`}>
          <LineIcon name="x" color={theme.textSecondary} size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}

function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (title: string) => void }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const submit = () => {
    if (!text.trim()) return;
    onAdd(text);
    setText('');
  };
  return (
    <View style={styles.addRow}>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        maxLength={PACKING_LIMIT}
        returnKeyType="done"
        accessibilityLabel={placeholder}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
      />
      <Button label="Add" size="sm" variant="secondary" onPress={submit} disabled={!text.trim()} />
    </View>
  );
}

/**
 * The trip's packing lists: one shared list for things the group needs just one of, and a list for each person.
 * Everyone can see how everyone's packing is going; you tick off and change only your own and the shared one.
 * "Ideas for this trip" asks the AI for weather-aware suggestions (Travel credits).
 */
export function TripPackingSheet({ trip, people, me, onClose }: { trip: Trip; people: User[]; me: string | undefined; onClose: () => void }) {
  const theme = useTheme();
  const packing = useTripPacking(trip.id, me, true);
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<PackingIdeas | null>(null);
  const [asking, setAsking] = useState(false);
  const [othersOpen, setOthersOpen] = useState<string | null>(null);

  const shared = packing.items.filter((i) => i.ownerId === null);
  const mine = packing.items.filter((i) => i.ownerId === me);
  const others = useMemo(
    () =>
      people
        .filter((p) => p.id !== me)
        .map((p) => ({ person: p, items: packing.items.filter((i) => i.ownerId === p.id) }))
        .filter((o) => o.items.length),
    [people, packing.items, me],
  );
  const run = (p: Promise<unknown>) => p.then(() => setError(null), (e: Error) => setError(e.message));

  const ask = async () => {
    setAsking(true);
    setError(null);
    try {
      setIdeas(await suggestPacking(trip.id, packing.items.map((i) => i.title)));
    } catch (e) {
      setError(e instanceof PackingError && e.noCredits ? 'You’re out of Travel credits. You can top up from Plan & billing.' : (e as Error).message);
    } finally {
      setAsking(false);
    }
  };
  const addIdea = (title: string, sharedIdea: boolean) => {
    setIdeas((cur) => (cur ? { ...cur, items: cur.items.filter((i) => i.title !== title) } : cur));
    void run(packing.add([title], sharedIdea ? null : (me ?? null)));
  };
  const addAllIdeas = () => {
    if (!ideas) return;
    const own = ideas.items.filter((i) => !i.shared).map((i) => i.title);
    const group = ideas.items.filter((i) => i.shared).map((i) => i.title);
    setIdeas({ ...ideas, items: [] });
    void run(Promise.all([packing.add(own, me ?? null), packing.add(group, null)]));
  };
  const progress = (list: PackingItem[]) => (list.length ? `${list.filter((i) => i.packed).length} of ${list.length} packed` : 'Nothing yet');

  return (
    <TitledSheet title="Packing list" intro="One shared list for what the group needs just one of, and a list for each person. Everyone can see how packing is going." onClose={onClose}>
      {packing.missing ? (
        <ThemedText type="small" themeColor="textSecondary">
          The packing list needs a database update first: run group-trip-tools.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}

      <View style={{ gap: Spacing.one }}>
        <View style={styles.head}>
          <ThemedText type="smallBold">Your list</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {progress(mine)}
          </ThemedText>
        </View>
        {mine.map((i) => (
          <Row key={i.id} item={i} can onToggle={() => run(packing.toggle(i.id))} onRemove={() => run(packing.remove(i.id))} />
        ))}
        <AddRow placeholder="Add something to pack" onAdd={(t) => run(packing.add([t], me ?? null))} />
        {!mine.length && !ideas ? (
          <Pressable onPress={() => run(packing.add(STARTER_ITEMS, me ?? null))} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Start with the basics
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <View style={{ gap: Spacing.one }}>
        <View style={styles.head}>
          <ThemedText type="smallBold">Shared by the group</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {progress(shared)}
          </ThemedText>
        </View>
        {shared.map((i) => (
          <Row key={i.id} item={i} can onToggle={() => run(packing.toggle(i.id))} onRemove={() => run(packing.remove(i.id))} />
        ))}
        <AddRow placeholder="Something only one of you needs to bring" onAdd={(t) => run(packing.add([t], null))} />
      </View>

      <View style={[styles.ideas, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold">Ideas for this trip</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Suggestions that fit the weather where and when you’re going, and what you’ve planned. Uses a few Travel credits.
        </ThemedText>
        {ideas ? (
          <>
            {ideas.weather ? <ThemedText type="small">{ideas.weather}</ThemedText> : null}
            {ideas.items.length ? (
              <View style={styles.chips}>
                {ideas.items.map((i) => (
                  <Pressable
                    key={i.title}
                    onPress={() => addIdea(i.title, i.shared)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${i.title} to ${i.shared ? 'the shared list' : 'your list'}`}
                    style={[styles.idea, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
                    <ThemedText type="small" style={{ fontSize: 13 }}>
                      + {i.title}
                      {i.shared ? ' (shared)' : ''}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                That’s everything. All added.
              </ThemedText>
            )}
            {ideas.items.length ? <Button label={`Add all ${ideas.items.length}`} size="sm" onPress={addAllIdeas} /> : null}
          </>
        ) : (
          <Button label={asking ? 'Thinking…' : 'Suggest what to pack'} size="sm" variant="secondary" disabled={asking} onPress={ask} />
        )}
      </View>

      {others.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Everyone else</ThemedText>
          {others.map(({ person, items }) => (
            <View key={person.id} style={{ gap: Spacing.one }}>
              <Pressable onPress={() => setOthersOpen(othersOpen === person.id ? null : person.id)} style={styles.head} accessibilityRole="button">
                <View style={styles.rowMain}>
                  <Avatar user={person} size={22} />
                  <ThemedText type="small">{shortName(person)}</ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {progress(items)}
                </ThemedText>
              </Pressable>
              {othersOpen === person.id ? items.map((i) => <Row key={i.id} item={i} can={false} onToggle={() => {}} onRemove={() => {}} />) : null}
            </View>
          ))}
        </View>
      ) : null}
    </TitledSheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 2 },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flex: 1 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.one },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two, paddingVertical: 8, fontSize: 14 },
  ideas: { borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  idea: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
