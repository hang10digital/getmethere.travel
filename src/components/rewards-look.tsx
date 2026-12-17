import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HoverHint } from '@/components/hover-hint';
import { LineIcon } from '@/components/line-icon';
import { VoteArrows } from '@/components/reviews';
import { ThemedText } from '@/components/themed-text';
import { CardTile, MarkLogo } from '@/components/wallet-ui';
import { Accent } from '@/constants/theme';
import { useContentVotes } from '@/hooks/use-content-votes';
import { useTheme } from '@/hooks/use-theme';
import { walletHolders } from '@/lib/api';
import { rewardsById, rewardsIcon } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { BANK_CURRENCIES, cardById, statusIn } from '@/lib/wallet';
import { cardArt } from '@/lib/wallet-art';

/**
 * The top of a credit card's quick look: the card itself (the issuer's art, or the drawn card when there's
 * none), on a soft band in the card's own colours. Mark, 2026-12-17: "show the actual credit card image".
 */
export function CardArtBanner({ id }: { id: string }) {
  const card = cardById(id);
  if (!card) return null;
  const art = cardArt(card);
  return (
    <View style={styles.band}>
      <LinearGradient colors={art.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} />
      <View style={styles.cardShadow}>
        <CardTile card={card} width={250} />
      </View>
    </View>
  );
}

/** The top of a rewards program's quick look: its logo on the program colours. */
export function ProgramBanner({ id, colors }: { id: string; colors: [string, string] }) {
  const r = rewardsById(id);
  return (
    <View style={[styles.band, { height: 120 }]}>
      <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
      {r ? <MarkLogo mark={rewardsIcon(r)} size={64} /> : null}
    </View>
  );
}

/**
 * Community numbers on a card's or program's quick look: how many travellers have it in their wallet
 * (counts only, never who; rewards-stats.sql), whether you do, and up/down votes like places and cities.
 */
export function RewardsStats({ kind, id }: { kind: 'card' | 'program'; id: string }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const votes = useContentVotes(kind, id);
  const program = kind === 'program' ? rewardsById(id) : undefined;
  // A bank currency (Membership Rewards, Ultimate Rewards…) is "held" through any card that earns it.
  const bank = kind === 'program' ? BANK_CURRENCIES.find((c) => c.id === id) : undefined;
  // Keyed by the card or program, so stepping ← → never shows the last one's number.
  const [counted, setCounted] = useState<{ key: string; n: number | null } | null>(null);
  const key = `${kind}:${id}`;
  useEffect(() => {
    let live = true;
    walletHolders(kind === 'card' ? { cards: [id] } : bank ? { cards: bank.cards } : { program: id }).then((n) => live && setCounted({ key, n }));
    return () => {
      live = false;
    };
  }, [kind, id, bank, key]);
  const count = counted?.key === key ? counted.n : null;

  const yours = !!wallet && (kind === 'card' ? wallet.cards.includes(id) : bank ? bank.cards.some((c) => wallet.cards.includes(c)) : !!statusIn(wallet, id));
  const status = wallet && kind === 'program' && !bank ? statusIn(wallet, id) : undefined;
  const n = count ?? 0;
  const people = `${n.toLocaleString()} ${n === 1 ? 'traveller' : 'travellers'}`;
  const [icon, short, hint] =
    kind === 'card'
      ? (['wallet', `${n.toLocaleString()} in wallets`, `${people} ${n === 1 ? 'has' : 'have'} this card in their wallet`] as const)
      : bank
        ? (['wallet', `${n.toLocaleString()} collect it`, `${people} ${n === 1 ? 'has' : 'have'} a card that earns ${program?.name ?? 'these points'}`] as const)
        : (['users', `${n.toLocaleString()} ${n === 1 ? 'member' : 'members'}`, `${people} ${n === 1 ? 'is a member' : 'are members'} of ${program?.name ?? 'this program'}`] as const);

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <HoverHint label={hint} style={styles.chip}>
          <LineIcon name={icon} color={theme.textSecondary} size={14} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.chipText}>
            {short}
          </ThemedText>
        </HoverHint>
        {yours ? (
          <HoverHint label={kind === 'card' ? 'This card is in your wallet' : 'You have this in your wallet'} style={styles.chip}>
            <LineIcon name="check" color={Accent} size={14} />
            <ThemedText type="small" style={[styles.chipText, { color: Accent }]}>
              {status && status !== 'member' ? `Yours · ${status}` : 'Yours'}
            </ThemedText>
          </HoverHint>
        ) : null}
      </View>
      <VoteArrows votes={votes.votes} mine={votes.mine} signedIn={votes.signedIn} onSave={votes.save} onRemove={votes.remove} />
    </View>
  );
}

const styles = StyleSheet.create({
  band: { height: 200, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  cardShadow: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, borderRadius: 15 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipText: { fontWeight: '600' },
});
