import { useCallback, useEffect, useState } from 'react';

import type { ImageSource } from 'expo-image';

import { supabase } from './supabase';

/**
 * Family members: kids, a partner or grandparent who isn't on Getmethere, and pets. Not accounts: a
 * traveller adds them once on their profile and then puts them on any trip they're on in one tap
 * (family-members.sql). They're private: only their person sees the list; people on a trip see the ones
 * on that trip (first name, age, avatar), never the note.
 *
 * On a trip they count like budget guests: kids and grown-ups take a share of costs that rolls up to
 * their person (lib/budget.ts budgetPeople), pets don't. None of them count toward the people-per-trip cap.
 */
export type FamilyKind = 'kid' | 'adult' | 'pet';

export type FamilyMember = {
  id: string;
  ownerId: string;
  name: string;
  kind: FamilyKind;
  /** Birth year, for an age ("7") and baby/lap-infant reminders. Optional. */
  birthYear: number | null;
  /** `fam:<name>` from FAMILY_AVATARS. Null: picked from the id. */
  avatar: string | null;
  /** Owner only: "needs a car seat", "nut allergy". Read by their own AI planner; never shown to others. */
  needs?: string | null;
};

/** Most family members one person can add (the database checks the same number: family-members.sql). */
export const FAMILY_MAX = 12;
export const FAMILY_NAME_MAX = 40;
export const FAMILY_NEEDS_MAX = 200;

export const FAMILY_KINDS: { value: FamilyKind; label: string; hint: string }[] = [
  { value: 'kid', label: 'Kid', hint: 'Children and babies' },
  { value: 'adult', label: 'Grown-up', hint: 'A partner, parent or nanny who isn’t on Getmethere' },
  { value: 'pet', label: 'Pet', hint: 'Dogs, cats and other travel buddies' },
];

export type FamilyAvatar = { id: string; label: string; kind: FamilyKind; source: number };

/** Our own flat drawings (scripts/avatars/family.py). Stored as `fam:<name>`. */
export const FAMILY_AVATARS: FamilyAvatar[] = [
  { id: 'fam:kid-cap', label: 'Kid in a cap', kind: 'kid', source: require('@/assets/avatars/family/kid-cap.png') },
  { id: 'fam:kid-pigtails', label: 'Kid with pigtails', kind: 'kid', source: require('@/assets/avatars/family/kid-pigtails.png') },
  { id: 'fam:kid-curly', label: 'Kid with curly hair', kind: 'kid', source: require('@/assets/avatars/family/kid-curly.png') },
  { id: 'fam:kid-spiky', label: 'Kid with spiky hair', kind: 'kid', source: require('@/assets/avatars/family/kid-spiky.png') },
  { id: 'fam:kid-long', label: 'Kid with long hair', kind: 'kid', source: require('@/assets/avatars/family/kid-long.png') },
  { id: 'fam:kid-sunhat', label: 'Kid in a sun hat', kind: 'kid', source: require('@/assets/avatars/family/kid-sunhat.png') },
  { id: 'fam:kid-beanie', label: 'Kid in a beanie', kind: 'kid', source: require('@/assets/avatars/family/kid-beanie.png') },
  { id: 'fam:kid-goggles', label: 'Kid with swim goggles', kind: 'kid', source: require('@/assets/avatars/family/kid-goggles.png') },
  { id: 'fam:baby-tuft', label: 'Baby', kind: 'kid', source: require('@/assets/avatars/family/baby-tuft.png') },
  { id: 'fam:baby-bonnet', label: 'Baby in a bonnet', kind: 'kid', source: require('@/assets/avatars/family/baby-bonnet.png') },
  { id: 'fam:grown-glasses', label: 'Grown-up with glasses', kind: 'adult', source: require('@/assets/avatars/family/grown-glasses.png') },
  { id: 'fam:grown-bun', label: 'Grown-up with a bun', kind: 'adult', source: require('@/assets/avatars/family/grown-bun.png') },
  { id: 'fam:grown-beard', label: 'Grown-up with a beard', kind: 'adult', source: require('@/assets/avatars/family/grown-beard.png') },
  { id: 'fam:pet-dog', label: 'Dog', kind: 'pet', source: require('@/assets/avatars/family/pet-dog.png') },
  { id: 'fam:pet-dog-spot', label: 'Spotty dog', kind: 'pet', source: require('@/assets/avatars/family/pet-dog-spot.png') },
  { id: 'fam:pet-dog-dark', label: 'Black dog', kind: 'pet', source: require('@/assets/avatars/family/pet-dog-dark.png') },
  { id: 'fam:pet-cat', label: 'Ginger cat', kind: 'pet', source: require('@/assets/avatars/family/pet-cat.png') },
  { id: 'fam:pet-cat-grey', label: 'Grey cat', kind: 'pet', source: require('@/assets/avatars/family/pet-cat-grey.png') },
];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The member's picture: the one they picked, else one of their kind picked from their id (never changes). */
export function familyAvatar(m: Pick<FamilyMember, 'id' | 'kind' | 'avatar'>): ImageSource | number {
  const picked = m.avatar ? FAMILY_AVATARS.find((a) => a.id === m.avatar) : undefined;
  if (picked) return picked.source;
  const own = FAMILY_AVATARS.filter((a) => a.kind === m.kind && !(m.kind === 'kid' && a.id.startsWith('fam:baby')));
  return own[hash(m.id) % own.length].source;
}

/** Age this year (a birth year is all we keep), or null. */
export function familyAge(m: Pick<FamilyMember, 'birthYear'>, now = new Date()): number | null {
  if (!m.birthYear) return null;
  const age = now.getFullYear() - m.birthYear;
  return age >= 0 && age < 120 ? age : null;
}

/** "Lily, 7", "Max, baby", "Biscuit 🐾". */
export function familyLabel(m: Pick<FamilyMember, 'name' | 'kind' | 'birthYear'>): string {
  if (m.kind === 'pet') return `${m.name} 🐾`;
  const age = familyAge(m);
  if (age === null || m.kind === 'adult') return m.name;
  return `${m.name}, ${age < 2 ? 'baby' : age}`;
}

/** Kids under 2 (lap infants on most airlines), for reminders. */
export const isBaby = (m: Pick<FamilyMember, 'kind' | 'birthYear'>) => m.kind === 'kid' && (familyAge(m) ?? 99) < 2;

/** "2 kids and a dog", "1 kid", "" — for one-line summaries. */
export function familySummary(list: Pick<FamilyMember, 'kind'>[]): string {
  const kids = list.filter((m) => m.kind === 'kid').length;
  const grown = list.filter((m) => m.kind === 'adult').length;
  const pets = list.filter((m) => m.kind === 'pet').length;
  const parts = [
    kids ? `${kids} ${kids === 1 ? 'kid' : 'kids'}` : '',
    grown ? `${grown} more ${grown === 1 ? 'grown-up' : 'grown-ups'}` : '',
    pets ? (pets === 1 ? 'a pet' : `${pets} pets`) : '',
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');
}

/** The id a family member has as a budget guest and on a plan's Who's going (details.guests). */
export const familyGuestId = (memberId: string) => `f-${memberId}`;

const NEEDS_SQL = 'Family needs a database update first: run family-members.sql in the Supabase SQL Editor.';
const tidyError = (message: string) => (/family_members|trip_family|trip_family_list|schema cache/.test(message) ? NEEDS_SQL : message);

type Row = { id: string; owner_id: string; name: string; kind: FamilyKind; birth_year: number | null; avatar: string | null; needs?: string | null };
const fromRow = (r: Row): FamilyMember => ({
  id: r.id,
  ownerId: r.owner_id,
  name: r.name,
  kind: r.kind,
  birthYear: r.birth_year ?? null,
  avatar: r.avatar ?? null,
  needs: r.needs ?? null,
});

// ---------- Your family (profile) ----------

let demoFamily: FamilyMember[] = [];
const listeners = new Set<(l: FamilyMember[]) => void>();
let cache: { owner: string; list: FamilyMember[] } | null = null;
const publish = (owner: string, list: FamilyMember[]) => {
  cache = { owner, list };
  for (const fn of listeners) fn(list);
};

export type FamilyDraft = { name: string; kind: FamilyKind; birthYear: number | null; avatar: string | null; needs: string | null };

function cleanDraft(d: FamilyDraft) {
  const name = d.name.trim().slice(0, FAMILY_NAME_MAX);
  if (!name) throw new Error('Add their name first.');
  const year = new Date().getFullYear();
  if (d.birthYear !== null && (d.birthYear < year - 119 || d.birthYear > year)) throw new Error('That birth year doesn’t look right.');
  return {
    name,
    kind: d.kind,
    birth_year: d.birthYear,
    avatar: d.avatar,
    needs: d.needs?.trim().slice(0, FAMILY_NEEDS_MAX) || null,
  };
}

/** The signed-in traveller's own family, kept in step across screens. */
export function useMyFamily(userId: string | null | undefined) {
  const [list, setList] = useState<FamilyMember[]>(() => (cache && cache.owner === userId ? cache.list : []));
  const [loaded, setLoaded] = useState(!!cache && cache.owner === userId);
  const [missingTable, setMissingTable] = useState(false);

  useEffect(() => {
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);
  useEffect(() => {
    if (!userId) return;
    if (!supabase) {
      // Demo mode: kept in memory for this visit.
      void Promise.resolve().then(() => {
        publish(userId, demoFamily);
        setLoaded(true);
      });
      return;
    }
    let live = true;
    supabase
      .from('family_members')
      .select('id, owner_id, name, kind, birth_year, avatar, needs')
      .eq('owner_id', userId)
      .order('sort')
      .order('created_at')
      .then(({ data, error }) => {
        if (!live) return;
        setLoaded(true);
        if (error) return setMissingTable(true);
        publish(userId, (data as Row[]).map(fromRow));
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const add = useCallback(
    async (d: FamilyDraft): Promise<FamilyMember | null> => {
      if (!userId) return null;
      const current = cache?.owner === userId ? cache.list : [];
      if (current.length >= FAMILY_MAX) throw new Error(`You can add up to ${FAMILY_MAX} family members.`);
      const row = cleanDraft(d);
      if (!supabase) {
        const m: FamilyMember = { id: `demo-${Math.random().toString(36).slice(2, 10)}`, ownerId: userId, name: row.name, kind: row.kind, birthYear: row.birth_year, avatar: row.avatar, needs: row.needs };
        demoFamily = [...current, m];
        publish(userId, demoFamily);
        return m;
      }
      const { data, error } = await supabase
        .from('family_members')
        .insert({ ...row, owner_id: userId, sort: current.length })
        .select('id, owner_id, name, kind, birth_year, avatar, needs')
        .single();
      if (error) throw new Error(tidyError(error.message));
      const m = fromRow(data as Row);
      publish(userId, [...current, m]);
      return m;
    },
    [userId],
  );

  const update = useCallback(
    async (id: string, d: FamilyDraft) => {
      if (!userId) return;
      const current = cache?.owner === userId ? cache.list : [];
      const row = cleanDraft(d);
      const next = current.map((m) => (m.id === id ? { ...m, name: row.name, kind: row.kind, birthYear: row.birth_year, avatar: row.avatar, needs: row.needs } : m));
      if (supabase) {
        const { error } = await supabase.from('family_members').update(row).eq('id', id);
        if (error) throw new Error(tidyError(error.message));
      } else demoFamily = next;
      publish(userId, next);
    },
    [userId],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!userId) return;
      const current = cache?.owner === userId ? cache.list : [];
      if (supabase) {
        const { error } = await supabase.from('family_members').delete().eq('id', id);
        if (error) throw new Error(tidyError(error.message));
      } else demoFamily = current.filter((m) => m.id !== id);
      publish(userId, current.filter((m) => m.id !== id));
    },
    [userId],
  );

  return { list, loaded, missingTable, add, update, remove };
}

// ---------- Family on a trip ----------

type TripRow = { member_id: string; owner_id: string; name: string; kind: FamilyKind; birth_year: number | null; avatar: string | null };
const demoTrips = new Map<string, FamilyMember[]>();

/**
 * The family members on a trip (everyone's), for people on the trip only (enabled = false for anyone else),
 * with add/remove for the signed-in traveller's own family.
 */
export function useTripFamily(tripId: string, enabled: boolean) {
  const [list, setList] = useState<FamilyMember[]>([]);
  const [missingTable, setMissingTable] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    if (!supabase) {
      void Promise.resolve().then(() => setList(demoTrips.get(tripId) ?? []));
      return;
    }
    let live = true;
    supabase.rpc('trip_family_list', { p_trip: tripId }).then(({ data, error }) => {
      if (!live) return;
      if (error) return setMissingTable(true);
      setList(((data ?? []) as TripRow[]).map((r) => fromRow({ ...r, id: r.member_id })));
    });
    return () => {
      live = false;
    };
  }, [tripId, enabled, tick]);

  const add = useCallback(
    async (m: FamilyMember) => {
      setList((l) => (l.some((x) => x.id === m.id) ? l : [...l, { ...m, needs: undefined }]));
      if (!supabase) {
        demoTrips.set(tripId, [...(demoTrips.get(tripId) ?? []).filter((x) => x.id !== m.id), m]);
        return;
      }
      const { error } = await supabase.from('trip_family').insert({ trip_id: tripId, member_id: m.id, owner_id: m.ownerId });
      if (error && !/duplicate key/.test(error.message)) {
        setList((l) => l.filter((x) => x.id !== m.id));
        throw new Error(tidyError(error.message));
      }
    },
    [tripId],
  );

  const remove = useCallback(
    async (memberId: string) => {
      const before = list;
      setList((l) => l.filter((x) => x.id !== memberId));
      if (!supabase) {
        demoTrips.set(tripId, (demoTrips.get(tripId) ?? []).filter((x) => x.id !== memberId));
        return;
      }
      const { error } = await supabase.from('trip_family').delete().eq('trip_id', tripId).eq('member_id', memberId);
      if (error) {
        setList(before);
        throw new Error(tidyError(error.message));
      }
    },
    [tripId, list],
  );

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { list: enabled ? list : [], missingTable, add, remove, reload };
}

/** Puts some of your own family on a trip (AI drafts, New trip). Quietly does nothing before the SQL is run. */
export async function addFamilyToTrip(tripId: string, members: Pick<FamilyMember, 'id' | 'ownerId'>[]) {
  if (!members.length) return;
  if (!supabase) {
    const known = cache?.list ?? [];
    demoTrips.set(tripId, known.filter((m) => members.some((x) => x.id === m.id)));
    return;
  }
  await supabase
    .from('trip_family')
    .insert(members.map((m) => ({ trip_id: tripId, member_id: m.id, owner_id: m.ownerId })))
    .then(
      () => undefined,
      () => undefined,
    );
}

/**
 * Trip-time reminders for the family on a trip: passports for kids abroad, car seats with a hire car,
 * lap-infant tickets on flights, pet-friendly stays. Short lines; the trip page shows them in the family card.
 */
export function familyReminders(family: FamilyMember[], trip: { abroad: boolean; flights: boolean; car: boolean; stays: boolean }): string[] {
  const kids = family.filter((m) => m.kind === 'kid');
  const pets = family.filter((m) => m.kind === 'pet');
  const out: string[] = [];
  if (kids.length && trip.abroad) out.push(`${kids.length === 1 ? `${kids[0].name} needs` : 'Every child needs'} their own passport, babies too. Check it's valid 6 months past the trip.`);
  if (kids.some(isBaby) && trip.flights) out.push('Under-2s fly on a lap ticket on most airlines: add them when you book, and ask for a bassinet on long flights.');
  if (kids.some((k) => (familyAge(k) ?? 0) < 8) && trip.car) out.push('Ask for car seats or boosters with the hire car, or bring your own.');
  if (pets.length && trip.stays) out.push(`Check each stay takes pets before you book${pets.length === 1 ? ` (${pets[0].name})` : ''}.`);
  if (pets.length && trip.abroad) out.push('Pets crossing borders usually need a microchip, rabies shot and a health certificate. Check the rules early.');
  return out;
}
