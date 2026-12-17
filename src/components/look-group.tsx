import { Link, router, type Href } from 'expo-router';
import { cloneElement, createContext, lazy, Suspense, useContext, useEffect, useId, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Platform, type GestureResponderEvent } from 'react-native';

import type { LookCard } from './ask-quick-look';

// The fly-out is big (place info, trip previews, maps), so it only loads on the first tap.
const QuickLook = lazy(() => import('./ask-quick-look').then((m) => ({ default: m.AskQuickLook })));

type Group = {
  add: (id: string, get: () => LookCard) => () => void;
  open: (id: string) => void;
};

const LookCtx = createContext<Group | null>(null);

/**
 * Cards inside a LookGroup open a quick look (side panel on wide screens, bottom sheet on phones, expand for a
 * big popup) instead of their page, with ← → stepping through every card in the group in the order they're
 * shown (Mark, 2026-12-17: "explore quickly without clicking through to each one"). Cmd/Ctrl-click still opens
 * the page, and the quick look has View details. Outside a group the same cards are plain links, so pages
 * that should navigate (your own trips) are untouched.
 */
export function LookGroup({ children }: { children: ReactNode }) {
  // Insertion order = the order cards mounted, which is the order they're shown (Show more appends).
  const cards = useRef(new Map<string, () => LookCard>());
  const [open, setOpen] = useState<{ list: LookCard[]; index: number } | null>(null);
  const group = useMemo<Group>(
    () => ({
      add: (id, get) => {
        cards.current.set(id, get);
        return () => void cards.current.delete(id);
      },
      open: (id) => {
        const ids = [...cards.current.keys()];
        const list = ids.map((k) => cards.current.get(k)!());
        const index = ids.indexOf(id);
        if (index >= 0) setOpen({ list, index });
      },
    }),
    [],
  );
  return (
    <LookCtx.Provider value={group}>
      {children}
      {open ? (
        <Suspense fallback={null}>
          <QuickLook cards={open.list} index={open.index} onIndex={(index) => setOpen((o) => (o ? { ...o, index } : o))} onClose={() => setOpen(null)} />
        </Suspense>
      ) : null}
    </LookCtx.Provider>
  );
}

/** True with a modifier key held (open the page itself, in a new tab on the web). */
const wantsPage = (e?: GestureResponderEvent) => {
  const n = e?.nativeEvent as unknown as { metaKey?: boolean; ctrlKey?: boolean; button?: number } | undefined;
  return !!(n?.metaKey || n?.ctrlKey || n?.button === 1);
};

/**
 * A card's link that becomes a quick look inside a LookGroup. `children` is the card's own Pressable (as with
 * Link asChild). Without a group, or without a `look`, it's exactly Link asChild.
 */
export function LookLink({ href, look, children }: { href: Href; look?: LookCard | null; children: ReactElement<{ onPress?: (e: GestureResponderEvent) => void }> }) {
  const group = useContext(LookCtx);
  const id = useId();
  const latest = useRef(look);
  useEffect(() => {
    latest.current = look;
  });
  const on = !!(group && look);
  useEffect(() => (group && on ? group.add(id, () => latest.current!) : undefined), [group, id, on]);
  if (!group || !look) {
    return (
      <Link href={href} asChild>
        {children}
      </Link>
    );
  }
  const own = children.props.onPress;
  return cloneElement(children, {
    onPress: (e: GestureResponderEvent) => {
      own?.(e);
      if (wantsPage(e)) {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof href === 'string') window.open(href, '_blank');
        else router.push(href);
        return;
      }
      group.open(id);
    },
  });
}

/** For cards that aren't a Link: the press handler a LookGroup gives this card, or null outside a group. */
export function useLookPress(look: LookCard | null | undefined): (() => void) | null {
  const group = useContext(LookCtx);
  const id = useId();
  const latest = useRef(look);
  useEffect(() => {
    latest.current = look;
  });
  const on = !!(group && look);
  useEffect(() => (group && on ? group.add(id, () => latest.current!) : undefined), [group, id, on]);
  return group && look ? () => group.open(id) : null;
}
