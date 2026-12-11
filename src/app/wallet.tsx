import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadWallet, saveWallet } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import {
  allianceStatus,
  CARDS,
  cardLabel,
  EMPTY_WALLET,
  MEMBERSHIPS,
  NETWORK_NAMES,
  passesOf,
  PROGRAMS,
  type Wallet,
} from '@/lib/wallet';

/**
 * Your travel wallet: pick the cards, loyalty programs and memberships you have. Private to you.
 * Changes save as you tap. We only keep which products you hold, never numbers.
 */
export default function WalletScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const stored = useStore(selectMyWallet);
  const { loading } = useLoad(() => loadWallet(), user?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<Record<string, boolean>>({});

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  const wallet = stored ?? EMPTY_WALLET;

  const save = async (next: Wallet) => {
    setError(null);
    try {
      await saveWallet(next);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const toggle = (list: 'cards' | 'memberships', id: string) =>
    save({ ...wallet, [list]: wallet[list].includes(id) ? wallet[list].filter((x) => x !== id) : [...wallet[list], id] });
  const toggleProgram = (id: string) =>
    save({
      ...wallet,
      programs: wallet.programs.some((p) => p.id === id) ? wallet.programs.filter((p) => p.id !== id) : [...wallet.programs, { id }],
    });
  const setTier = (id: string, tier: string) =>
    save({ ...wallet, programs: wallet.programs.map((p) => (p.id === id ? { id, tier: p.tier === tier ? undefined : tier } : p)) });

  const networks = [...new Set(passesOf(wallet).map((p) => NETWORK_NAMES[p.network]))];
  const status = Object.values(allianceStatus(wallet)).map((s) => s!.level);
  const perks = [...networks, ...status];

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Cards & memberships</ThemedText>
        <ThemedText themeColor="textSecondary">
          Pick what you carry and we&apos;ll show which lounges you can use on each flight, and your status on hotel deals. Only you can see
          this. We never ask for card or account numbers.
        </ThemedText>
      </View>

      {perks.length > 0 && (
        <Card>
          <ThemedText type="smallBold">What this gets you</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {perks.join(' · ')}
          </ThemedText>
          <Link href="/lounges">
            <ThemedText type="small" style={{ color: Accent }}>
              See lounges you can use →
            </ThemedText>
          </Link>
        </Card>
      )}

      <Section
        title="Travel credit cards"
        expanded={!!showAll.cards}
        onExpand={() => setShowAll({ ...showAll, cards: !showAll.cards })}
        items={CARDS.map((c) => ({ id: c.id, label: cardLabel(c) }))}
        selected={wallet.cards}
        onToggle={(id) => toggle('cards', id)}
      />

      <Section
        title="Airline and hotel programs"
        hint="Add a program, then tap your status."
        expanded={!!showAll.programs}
        onExpand={() => setShowAll({ ...showAll, programs: !showAll.programs })}
        items={PROGRAMS.map((p) => ({ id: p.id, label: p.name }))}
        selected={wallet.programs.map((p) => p.id)}
        onToggle={toggleProgram}>
        {wallet.programs.map((wp) => {
          const p = PROGRAMS.find((x) => x.id === wp.id)!;
          return (
            <View key={wp.id} style={{ gap: Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary">
                {p.name} status
              </ThemedText>
              <Row>
                {p.tiers.map((t) => (
                  <Chip key={t} label={t} selected={wp.tier === t} onPress={() => setTier(wp.id, t)} />
                ))}
              </Row>
            </View>
          );
        })}
      </Section>

      <Section
        title="Lounge and travel memberships"
        expanded
        items={MEMBERSHIPS.map((m) => ({ id: m.id, label: m.name }))}
        selected={wallet.memberships}
        onToggle={(id) => toggle('memberships', id)}
      />

      <ErrorText message={error} />
      {loading ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          Saved as you go. Perks change often, so check with your card or airline before you rely on them.
        </ThemedText>
      )}
    </Screen>
  );
}

/** A list of things to pick. Shows what you hold plus the first few others, with "Show all". */
function Section({
  title,
  hint,
  items,
  selected,
  onToggle,
  expanded,
  onExpand,
  children,
}: {
  title: string;
  hint?: string;
  items: { id: string; label: string }[];
  selected: string[];
  onToggle: (id: string) => void;
  expanded: boolean;
  onExpand?: () => void;
  children?: React.ReactNode;
}) {
  const visible = expanded ? items : [...items.filter((i) => selected.includes(i.id)), ...items.filter((i) => !selected.includes(i.id)).slice(0, 6)];
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
      <Row>
        {visible.map((i) => (
          <Chip key={i.id} label={selected.includes(i.id) ? `✓ ${i.label}` : i.label} selected={selected.includes(i.id)} onPress={() => onToggle(i.id)} />
        ))}
        {onExpand && visible.length < items.length ? (
          <Pressable onPress={onExpand} hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Show all
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      {children}
    </View>
  );
}
