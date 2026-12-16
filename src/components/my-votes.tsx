import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SavedCard, SavedPlaceCard, type Entry, type TravelGroup } from './liked-things';
import { LineIcon } from './line-icon';
import { LoungeCard } from './lounge-card';
import { PhotoTagBelowBadge } from './place-card';
import { ThemedText } from './themed-text';
import { Chip, Row } from './ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadMyVotes, type MyVote } from '@/lib/api';
import type { Heart } from '@/lib/hearts';
import { airportByCode, loungeById } from '@/lib/lounges';
import { selectCurrentUser, useStore } from '@/lib/store';

/** The downvote colour used by the vote arrows. */
const DOWN = '#6C63D9';

export type VoteFilter = 'all' | 'up' | 'down';

/** "north-park" → "North Park", "san diego" → "San Diego". Only when we have no stored name. */
const titleCase = (s: string) =>
  decodeURIComponent(s)
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\p{L}/gu, (c) => c.toUpperCase());

/** A vote as a save-shaped thing, so it can use the same cards as My travel → Saved. */
function asHeart(v: MyVote): Heart {
  const bar = v.key.indexOf('|');
  const city = v.kind === 'place' ? v.key.slice(0, v.key.lastIndexOf('/')) : bar > 0 ? v.key.slice(0, bar) : v.key;
  const rest = v.kind === 'place' ? v.key.slice(v.key.lastIndexOf('/') + 1) : bar > 0 ? v.key.slice(bar + 1) : v.key;
  const fallbackName = v.kind === 'city' ? titleCase(v.key) : titleCase(rest);
  return {
    kind: v.kind,
    key: v.key,
    name: v.name || fallbackName,
    category: v.category ?? (v.kind === 'place' ? 'activity' : undefined),
    subtype: v.subtype,
    location: v.location || (v.kind === 'city' ? undefined : titleCase(city)),
    photoUrl: v.photoUrl,
    createdAt: v.votedAt,
  };
}

/** ▲ Upvoted / ▼ Downvoted over the top-left corner of a card's photo. */
function VoteBadge({ vote, comment }: { vote: 1 | -1; comment: boolean }) {
  const color = vote === 1 ? Accent : DOWN;
  return (
    <View style={styles.badge} pointerEvents="none" accessibilityLabel={`You ${vote === 1 ? 'upvoted' : 'downvoted'} this${comment ? ' and commented' : ''}`}>
      <LineIcon name={vote === 1 ? 'up' : 'down'} color={color} fill={color} size={13} />
      <ThemedText style={[styles.badgeText, { color }]}>{vote === 1 ? 'Upvoted' : 'Downvoted'}</ThemedText>
      {comment ? <ThemedText style={styles.badgeNote}>· 💬</ThemedText> : null}
    </View>
  );
}

function withBadge(v: MyVote, card: ReactNode) {
  return (
    <View key={`${v.kind}:${v.key}`}>
      <PhotoTagBelowBadge.Provider value>{card}</PhotoTagBelowBadge.Provider>
      <VoteBadge vote={v.vote} comment={v.hasComment} />
    </View>
  );
}

function entryOf(v: MyVote): Entry | null {
  const h = asHeart(v);
  const base = { id: `vote:${v.kind}:${v.key}`, name: h.name, where: [h.location, v.kind === 'city' ? h.name : ''].filter(Boolean).join(' '), added: v.votedAt, vote: v.vote };
  switch (v.kind) {
    case 'place':
      return { ...base, node: withBadge(v, <SavedPlaceCard heart={h} />) };
    case 'lounge': {
      const lounge = loungeById(v.key);
      if (!lounge) return null;
      return { ...base, name: lounge.name, where: `${lounge.airport} ${lounge.terminal} ${airportByCode(lounge.airport)?.city ?? ''}`, node: withBadge(v, <LoungeCard lounge={lounge} />) };
    }
    case 'city':
      return { ...base, node: withBadge(v, <SavedCard heart={h} icon="📍" standIn="landmarks" />) };
    case 'area':
      return { ...base, node: withBadge(v, <SavedCard heart={h} icon="🏘️" standIn="neighbourhoods" />) };
    case 'experience':
      return { ...base, node: withBadge(v, <SavedCard heart={h} icon="🎟️" standIn="tours" />) };
    default:
      return null;
  }
}

/**
 * Everything you've voted on (places, hotels, lounges, cities, neighbourhoods, experiences), newest vote
 * first, as one My travel group, with how many went each way. `counted` is false while a new account's
 * votes don't count toward public scores yet.
 */
export function useMyVotes(): { group: TravelGroup; ups: number; downs: number; counted: boolean; ready: boolean } {
  const user = useStore(selectCurrentUser);
  const [votes, setVotes] = useState<MyVote[] | null>(null);
  useLoad(() => loadMyVotes().then(setVotes), user?.id ?? '');
  const list = votes ?? [];
  const entries = list.map(entryOf).filter((e): e is Entry => !!e);
  return {
    group: {
      value: 'votes',
      label: 'Votes',
      title: 'Your votes',
      hint: 'Everything you’ve voted up or down. Tap one to change your vote or comment.',
      entries,
    },
    ups: entries.filter((e) => e.vote === 1).length,
    downs: entries.filter((e) => e.vote === -1).length,
    counted: list.every((v) => v.counted),
    ready: votes !== null,
  };
}

/** Only the upvotes or downvotes, when one is picked. */
export function filterVotes(group: TravelGroup, f: VoteFilter): TravelGroup {
  if (f === 'all') return group;
  const want = f === 'up' ? 1 : -1;
  return { ...group, entries: group.entries.filter((e) => e.vote === want) };
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  badgeText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  badgeNote: { fontSize: 11, lineHeight: 16, color: '#555' },
});

const VOTE_FILTERS: { value: VoteFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'up', label: '▲ Upvoted' },
  { value: 'down', label: '▼ Downvoted' },
];

/** All / ▲ Upvoted N / ▼ Downvoted N, for Your votes. */
export function VoteFilterChips({ value, ups, downs, onChange }: { value: VoteFilter; ups: number; downs: number; onChange: (v: VoteFilter) => void }) {
  return (
    <Row style={{ gap: Spacing.two }}>
      {VOTE_FILTERS.map((f) => (
        <Chip
          key={f.value}
          label={f.value === 'up' ? `${f.label} ${ups}` : f.value === 'down' ? `${f.label} ${downs}` : f.label}
          selected={value === f.value}
          onPress={() => onChange(f.value)}
        />
      ))}
    </Row>
  );
}
