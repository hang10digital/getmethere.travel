import { LinearGradient } from 'expo-linear-gradient';
import { Link, Redirect, type Href } from 'expo-router';
import { useState } from 'react';

import { MemberNumber } from '@/components/travel-docs-ui';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { FromEmailNote, WalletStatements } from '@/components/wallet-statements';
import { BalanceField, CardTile, MarkLogo, MarkTile, StatusBadge, StatusCard } from '@/components/wallet-ui';
import { Accent, Spacing, WideContentWidth } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadWallet, saveWallet } from '@/lib/api';
import { programPage } from '@/lib/hotel-brands';
import { rewardsById, rewardsHref } from '@/lib/rewards';
import { selectAuthReady, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import {
  ALLIANCE_NAMES,
  allianceStatus,
  balancesOf,
  cardById,
  cleanWallet,
  CARDS,
  EMPTY_WALLET,
  MEMBERSHIPS,
  NETWORK_NAMES,
  passesOf,
  pointsName,
  programById,
  PROGRAMS,
  shownCurrencies,
  type Program,
  unitOf,
  type Wallet,
} from '@/lib/wallet';
import { allianceMetal, currencyMark, HOTEL_BRANDS, membershipMark, programMark, tierMetal } from '@/lib/wallet-art';

/** How many not-yet-added things each section shows before "Show all". */
const PREVIEW = 6;

/**
 * Your travel wallet: pick the cards, loyalty programs and memberships you have. Private to you.
 * Changes save as you tap. We only keep which products you hold, never numbers.
 */
function WalletBody() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const stored = useStore(selectMyWallet);
  const { loading } = useLoad(() => loadWallet(), user?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<Record<string, boolean>>({});
  const { width: screenWidth } = useWindowDimensions();

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  const wallet = cleanWallet(stored ?? EMPTY_WALLET);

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

  const setBalance = (id: string, balance: number, expires?: string) =>
    save({ ...wallet, points: [...wallet.points.filter((b) => b.id !== id), ...(balance || expires ? [{ id, balance, expires }] : [])] });
  const balanceField = (id: string) => {
    const b = wallet.points.find((x) => x.id === id);
    return (
      <View style={{ gap: 4 }}>
        <BalanceField key={`${id}-${b?.balance ?? 0}-${b?.expires ?? ''}`} unit={unitOf(id)} balance={b?.balance} expires={b?.expires} onSave={(n, e) => setBalance(id, n, e)} />
        {b?.from === 'email' ? <FromEmailNote asOf={b.asOf} /> : null}
      </View>
    );
  };
  const currencies = shownCurrencies(wallet);

  // Two cards a row on a phone, four on a wide screen.
  const inner = Math.min(screenWidth, WideContentWidth) - Spacing.four * 2;
  const perRow = inner >= 600 ? 4 : inner >= 420 ? 3 : 2;
  const cardWidth = Math.floor((inner - Spacing.three * (perRow - 1)) / perRow);
  const tileWidth = inner >= 560 ? Math.floor((inner - Spacing.two) / 2) : inner;

  /** What you hold, then a few others: enough to fill whole rows of `cols`. */
  const heldFirst = <T extends { id: string }>(items: T[], held: string[], key: string, cols: number) => {
    const mine = items.filter((i) => held.includes(i.id));
    const rest = items.filter((i) => !held.includes(i.id));
    const others = Math.ceil((mine.length + PREVIEW) / cols) * cols - mine.length;
    const visible = showAll[key] ? [...mine, ...rest] : [...mine, ...rest.slice(0, others)];
    return { visible, more: rest.length > others && !showAll[key] ? () => setShowAll({ ...showAll, [key]: true }) : undefined };
  };

  const cards = heldFirst(CARDS, wallet.cards, 'cards', perRow);
  const heldPrograms = wallet.programs.map((p) => p.id);
  const airlines = heldFirst(
    PROGRAMS.filter((p) => p.kind === 'airline'),
    heldPrograms,
    'airlines',
    tileWidth < inner ? 2 : 1,
  );
  const hotels = PROGRAMS.filter((p) => p.kind === 'hotel');

  const programTile = (p: Program) => {
    const wp = wallet.programs.find((x) => x.id === p.id);
    const level = wp?.tier ? p.levels?.[wp.tier] : undefined;
    const subtitle = level ?? (p.alliance ? ALLIANCE_NAMES[p.alliance] : (HOTEL_BRANDS[p.id] ?? 'Not in an alliance'));
    return (
      <MarkTile key={p.id} width={tileWidth} mark={programMark(p)} title={p.name} subtitle={subtitle} held={!!wp} onPress={() => toggleProgram(p.id)}>
        {wp ? (
          <>
            <View style={styles.badges}>
              {p.tiers.map((t) => (
                <StatusBadge key={t} label={t} metal={tierMetal(p.tiers, t)} outline={wp.tier !== t} onPress={() => setTier(p.id, t)} />
              ))}
            </View>
            {balanceField(p.id)}
            <MemberNumber id={p.id} name={p.name} />
            <View style={styles.tileLinks}>
              {rewardsById(p.id) ? (
                <Link href={rewardsHref(p.id)}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    How {rewardsById(p.id)!.name} works →
                  </ThemedText>
                </Link>
              ) : null}
              {programPage(p) ? (
                <Link href={programPage(p)!.href as Href}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    About {programPage(p)!.name} →
                  </ThemedText>
                </Link>
              ) : null}
            </View>
          </>
        ) : null}
      </MarkTile>
    );
  };

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Cards & memberships</ThemedText>
        <ThemedText themeColor="textSecondary">
          Add what you carry and we&apos;ll show the lounges you can use on each flight, and your status on hotel deals. Only you can see
          this. We never ask for card numbers. Member numbers you add are kept encrypted with your travel documents.
        </ThemedText>
        <View style={styles.tileLinks}>
          <Link href="/rewards">
            <ThemedText type="small" style={{ color: Accent }}>
              Guides to rewards programs →
            </ThemedText>
          </Link>
          <Link href="/documents">
            <ThemedText type="small" style={{ color: Accent }}>
              Travel documents →
            </ThemedText>
          </Link>
        </View>
      </View>

      <WalletHero wallet={wallet} />

      <Section title="Travel credit cards" hint="Tap a card to add it." onMore={cards.more}>
        <View style={styles.grid}>
          {cards.visible.map((c) => {
            const held = wallet.cards.includes(c.id);
            return <CardTile key={c.id} card={c} width={cardWidth} held={held} dimmed={!held} onPress={() => toggle('cards', c.id)} />;
          })}
        </View>
      </Section>

      {currencies.length > 0 ? (
        <Section title="Card points" hint="The points your cards earn. Type in your balances to see your total.">
          <View style={styles.tiles}>
            {currencies.map((c) => (
              <View key={c.id} style={[styles.pointsTile, { width: tileWidth }]}>
                <View style={styles.pointsHead}>
                  <MarkLogo mark={currencyMark(c.id)} size={36} />
                  <ThemedText type="smallBold">{c.name}</ThemedText>
                </View>
                {balanceField(c.id)}
                {rewardsById(c.id) ? (
                  <Link href={rewardsHref(c.id)}>
                    <ThemedText type="small" style={{ color: Accent }}>
                      Where these points go →
                    </ThemedText>
                  </Link>
                ) : null}
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Airlines" hint="Add a program, then tap your status." onMore={airlines.more}>
        <View style={styles.tiles}>{airlines.visible.map(programTile)}</View>
      </Section>

      <Section title="Hotels">
        <View style={styles.tiles}>{hotels.map(programTile)}</View>
      </Section>

      <Section title="Lounge and travel memberships">
        <View style={styles.tiles}>
          {MEMBERSHIPS.map((m) => {
            const opens = [...new Set(m.perks.map((p) => NETWORK_NAMES[p.network]))];
            return (
              <MarkTile
                key={m.id}
                width={tileWidth}
                mark={membershipMark(m)}
                title={m.name}
                subtitle={opens.length ? `Opens ${opens.join(', ')}` : 'Faster through the airport'}
                held={wallet.memberships.includes(m.id)}
                onPress={() => toggle('memberships', m.id)}>
                {wallet.memberships.includes(m.id) ? <MemberNumber id={m.id} name={m.name} /> : null}
              </MarkTile>
            );
          })}
        </View>
      </Section>

      <WalletStatements user={user} ids={[...wallet.programs.map((p) => p.id), ...currencies.map((c) => c.id)]} />

      <ErrorText message={error} />
      {loading ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          Saved as you go. Perks change often, so check with your card or airline before you rely on them. Card art and logos belong to their
          issuers and brands.
        </ThemedText>
      )}
    </Screen>
  );
}

/** The top of the page: your cards fanned out, the lounges they open, and your status. */
function WalletHero({ wallet }: { wallet: Wallet }) {
  const cards = wallet.cards.map(cardById).filter((c) => !!c);
  const networks = [...new Set(passesOf(wallet).map((p) => NETWORK_NAMES[p.network]))];
  const alliances = Object.values(allianceStatus(wallet)).map((s) => s!.level);
  const statuses = wallet.programs
    .filter((wp) => wp.tier)
    .map((wp) => ({ p: programById(wp.id)!, tier: wp.tier! }));
  const balances = balancesOf(wallet);
  const total = balances.reduce((sum, b) => sum + b.balance, 0);
  const empty = cards.length + networks.length + alliances.length + statuses.length + balances.length === 0;

  return (
    <View style={styles.hero}>
      <LinearGradient colors={['#14323A', '#0B1A24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.heroBody}>
        {cards.length > 0 ? (
          <View style={styles.fan}>
            {cards.slice(0, 5).map((c, i) => (
              <View key={c.id} style={{ marginLeft: i === 0 ? 0 : -84, transform: [{ rotate: `${(i - (Math.min(cards.length, 5) - 1) / 2) * 4}deg` }] }}>
                <CardTile card={c} width={150} />
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.heroText}>
          <ThemedText type="smallBold" style={styles.heroLabel}>
            WHAT THIS GETS YOU
          </ThemedText>
          {empty ? (
            <ThemedText style={{ color: '#FFFFFF' }}>
              Add your cards, airline and hotel programs below to see every lounge you can walk into and the status you carry.
            </ThemedText>
          ) : (
            <>
              {total > 0 ? (
                <View style={{ gap: Spacing.one }}>
                  <ThemedText style={styles.heroStat}>{formatPoints(total)} points & miles</ThemedText>
                  <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {balances
                      .slice(0, 4)
                      .map((b) => `${pointsName(b.id)} ${b.balance.toLocaleString('en-US')}`)
                      .join(' · ')}
                    {balances.length > 4 ? ` · +${balances.length - 4} more` : ''}
                  </ThemedText>
                </View>
              ) : null}
              {networks.length > 0 ? (
                <View style={{ gap: Spacing.two }}>
                  <ThemedText style={total > 0 ? styles.heroStatSmall : styles.heroStat}>
                    {networks.length} lounge {networks.length === 1 ? 'network' : 'networks'}
                  </ThemedText>
                  <View style={styles.badges}>
                    {networks.map((n) => (
                      <View key={n} style={styles.pill}>
                        <ThemedText type="small" style={{ color: '#FFFFFF' }}>
                          {n}
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
              {alliances.length > 0 ? (
                <View style={styles.badges}>
                  {alliances.map((l) => (
                    <StatusBadge key={l} label={l} metal={allianceMetal(l)} large />
                  ))}
                </View>
              ) : null}
              {statuses.length > 0 ? (
                <View style={styles.badges}>
                  {statuses.map(({ p, tier }) => (
                    programPage(p) ? (
                      <Link key={p.id} href={programPage(p)!.href as Href} accessibilityLabel={`About ${programPage(p)!.name}`}>
                        <StatusCard mark={programMark(p)} program={p.name} tier={tier} metal={tierMetal(p.tiers, tier)} />
                      </Link>
                    ) : (
                      <StatusCard key={p.id} mark={programMark(p)} program={p.name} tier={tier} metal={tierMetal(p.tiers, tier)} />
                    )
                  ))}
                </View>
              ) : null}
              <Link href="/flights/lounges">
                <ThemedText type="smallBold" style={{ color: '#7FE3D3' }}>
                  See lounges you can use →
                </ThemedText>
              </Link>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

/** 1,234,500 → "1.23M", 84,200 → "84,200". */
function formatPoints(n: number) {
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : n.toLocaleString('en-US');
}

function Section({ title, hint, onMore, children }: { title: string; hint?: string; onMore?: () => void; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ gap: Spacing.half }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      {children}
      {onMore ? (
        <Pressable onPress={onMore} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" style={{ color: Accent }}>
            Show all
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tileLinks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-start' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  hero: { borderRadius: Spacing.four, overflow: 'hidden' },
  heroBody: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.four, padding: Spacing.four },
  fan: { flexDirection: 'row', paddingVertical: Spacing.two, paddingLeft: Spacing.one },
  heroText: { flex: 1, minWidth: 260, gap: Spacing.three },
  heroLabel: { color: '#9FC9C2', letterSpacing: 1.2, fontSize: 12 },
  heroStat: { color: '#FFFFFF', fontSize: 26, lineHeight: 32, fontWeight: '700' },
  heroStatSmall: { color: '#FFFFFF', fontSize: 18, lineHeight: 24, fontWeight: '700' },
  pointsTile: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.three, backgroundColor: 'rgba(127,127,127,0.1)' },
  pointsHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pill: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
});

/**
 * The Wallet is free on every plan (cards, status and typed-in balances). Balances that update from
 * statement emails are Explorer and up (WalletStatements). Signed-out people go to sign in.
 */
export default function WalletScreen() {
  return <WalletBody />;
}
