import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { LIMITS } from '@/lib/limits';
import { loadAllPeople, loadFriends } from '@/lib/api';
import { looksLikeEmail } from '@/lib/invite-email';
import { friendLists, selectCurrentUser, selectFriendships, useStore, type State } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';

const selectUsers = (s: State) => s.users;

/**
 * Pick who's coming: travel friends as one-tap photo tiles, a search for any traveller, and email
 * addresses for people who aren't on Getmethere yet. `exclude` hides people already on the trip.
 */
const FIRST_FRIENDS = 7;
const MORE_FRIENDS = 16;

export function PeoplePicker({
  selected,
  onChange,
  emails,
  onEmailsChange,
  exclude = [],
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  emails: string[];
  onEmailsChange: (emails: string[]) => void;
  exclude?: string[];
}) {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const users = useStore(selectUsers);
  const friendships = useStore(selectFriendships);
  const [query, setQuery] = useState('');
  const [room, setRoom] = useState(FIRST_FRIENDS);
  useLoad(() => Promise.all([loadFriends(), loadAllPeople()]), me?.id ?? '');

  const { friends: friendIds } = friendLists(friendships, me?.id ?? null);
  const hidden = new Set([...(me ? [me.id] : []), ...exclude]);
  const friends = friendIds.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u && !hidden.has(u.id));
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const q = query.trim().toLowerCase();
  const results =
    !q || looksLikeEmail(q)
      ? []
      : users
      .filter((u) => !hidden.has(u.id) && (u.name.toLowerCase().includes(q) || (u.homeCity ?? '').toLowerCase().includes(q)))
      .sort((a, b) => Number(friendIds.includes(b.id)) - Number(friendIds.includes(a.id)))
          .slice(0, 6);

  const addEmail = () => {
    const e = q;
    if (!looksLikeEmail(e)) return;
    const known = users.find((u) => u.email && u.email.toLowerCase() === e);
    if (known && !hidden.has(known.id)) {
      if (!selected.includes(known.id)) onChange([...selected, known.id]);
    } else if (!emails.includes(e)) onEmailsChange([...emails, e]);
    setQuery('');
  };

  const picked = selected.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  // Lots of friends (200+): picked ones first, then the first 8, with a "+N more" tile; search finds the rest.
  const ordered = [...friends.filter((f) => selected.includes(f.id)), ...friends.filter((f) => !selected.includes(f.id))];
  const cut = Math.max(room, ordered.filter((f) => selected.includes(f.id)).length);
  const tiles = ordered.slice(0, cut);
  const more = ordered.length - tiles.length;

  return (
    <View style={{ gap: Spacing.three, zIndex: 20 }}>
      {friends.length > 0 ? (
        <View style={styles.tiles}>
          {tiles.map((f) => {
            const on = selected.includes(f.id);
            return (
              <Pressable key={f.id} onPress={() => toggle(f.id)} style={styles.tile} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={f.name}>
                <View style={[styles.ring, { borderColor: on ? Accent : 'transparent' }]}>
                  <Avatar user={f} size={52} />
                  {on ? (
                    <View style={styles.check}>
                      <ThemedText style={styles.checkText}>✓</ThemedText>
                    </View>
                  ) : null}
                </View>
                <ThemedText type="small" numberOfLines={1} themeColor={on ? 'text' : 'textSecondary'} style={{ textAlign: 'center' }}>
                  {shortName(f)}
                </ThemedText>
              </Pressable>
            );
          })}
          {more > 0 ? (
            <Pressable onPress={() => setRoom(cut + MORE_FRIENDS)} style={styles.tile} accessibilityRole="button" accessibilityLabel={`Show ${Math.min(more, MORE_FRIENDS)} more travel friends`}>
              <View style={[styles.ring, { borderColor: 'transparent' }]}>
                <View style={[styles.moreTile, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="smallBold">+{more}</ThemedText>
                </View>
              </View>
              <ThemedText type="small" numberOfLines={1} themeColor="textSecondary" style={{ textAlign: 'center' }}>
                More
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          No travel friends yet. Search for someone below or add their email, and they&apos;ll become your travel friend when they say yes.
        </ThemedText>
      )}

      <View style={{ zIndex: 20 }}>
        <View style={[styles.search, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          <ThemedText themeColor="textSecondary">＋</ThemedText>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={addEmail}
            placeholder="Search travellers, or type an email"
            maxLength={LIMITS.email}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
            accessibilityLabel="Search travellers or type an email"
          />
        </View>
        {results.length > 0 || looksLikeEmail(q) ? (
          <View style={[styles.list, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
            {looksLikeEmail(q) ? (
              <Pressable onPress={addEmail} style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small">✉️ Invite {q} by email</ThemedText>
              </Pressable>
            ) : null}
            {results.map((u) => {
              const on = selected.includes(u.id);
              return (
                <Pressable
                  key={u.id}
                  onPress={() => {
                    toggle(u.id);
                    setQuery('');
                  }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
                  <Avatar user={u} size={28} />
                  <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                    {u.name}
                    {u.homeCity ? <ThemedText type="small" themeColor="textSecondary">{`  ${u.homeCity}`}</ThemedText> : null}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {on ? 'Added ✓' : friendIds.includes(u.id) ? 'Travel friend' : 'Add + friend request'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {picked.some((p) => !friendIds.includes(p.id)) || emails.length > 0 ? (
        <View style={styles.chips}>
          {picked
            .filter((p) => !friendIds.includes(p.id))
            .map((p) => (
              <Chip key={p.id} label={shortName(p)} user={p} onRemove={() => toggle(p.id)} />
            ))}
          {emails.map((e) => (
            <Chip key={e} label={e} onRemove={() => onEmailsChange(emails.filter((x) => x !== e))} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Chip({ label, user, onRemove }: { label: string; user?: User; onRemove: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
      {user ? <Avatar user={user} size={22} /> : <ThemedText type="small">✉️</ThemedText>}
      <ThemedText type="small">{label}</ThemedText>
      <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel={`Remove ${label}`}>
        <ThemedText type="small" themeColor="textSecondary">
          ✕
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  moreTile: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  tile: { width: 64, alignItems: 'center', gap: 4 },
  ring: { borderWidth: 2, borderRadius: 30, padding: 2 },
  check: { position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#ffffff', fontSize: 12, lineHeight: 14, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  input: { flex: 1, fontSize: 15, paddingVertical: 2, outlineStyle: 'none' } as object,
  list: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.one, zIndex: 30 },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 999, paddingLeft: 4, paddingRight: Spacing.three, paddingVertical: 4 },
});
