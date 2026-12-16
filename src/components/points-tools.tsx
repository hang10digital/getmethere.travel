import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Answer, NumberField, parseAmount, pointsStyles, ProgramPicker, ProgramTiles, ToolCard } from '@/components/points-ui';
import { shortDate } from '@/lib/card-offers';
import { liveBonuses } from '@/lib/transfer-bonuses';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  centsLabel,
  dollars,
  POINT_FLOORS,
  POINT_VALUES,
  pointsLabel,
  pointValue,
  redemption,
  STATUS_GOALS,
  statusPrograms,
  transferTable,
  valuedPrograms,
  VERDICT_TEXT,
  worth,
} from '@/lib/points';
import { fullName, partnerOf, rewardsById, rewardsMark, rewardsPrograms, type RewardsProgram } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { bestCardsFor, cardGuide, cardGuideHref, cardName, SPEND_LABELS, type SpendKind } from '@/lib/card-guides';
import { cardById } from '@/lib/wallet';

/**
 * The points calculators, one per tool page (src/app/rewards/tools/[tool].tsx): is this redemption worth
 * it, what transfers give you, what your points are worth, how far you are from status, and our table
 * of point values. All on bundled data. `start` preselects a program, from a guide's `?program=` link.
 */

/** Cents a point for a redemption, against our value for the program. */
export function ValueTool({ start }: { start: RewardsProgram | null }) {
  const programs = valuedPrograms();
  const [id, setId] = useState(start && POINT_VALUES[start.id] !== undefined ? start.id : 'chase-ur');
  const [cash, setCash] = useState('');
  const [points, setPoints] = useState('');
  const [fees, setFees] = useState('');
  const r = redemption(parseAmount(cash), parseAmount(points), parseAmount(fees), id);
  const p = rewardsById(id);
  const floor = POINT_FLOORS[id];
  return (
    <ToolCard title="Is it worth it?" note="Compare an award with the cash price to see what each point gets you.">
      <ProgramPicker label="Points from" programs={programs} value={id} onChange={setId} />
      <View style={pointsStyles.fields}>
        <NumberField label="Cash price" prefix="$" value={cash} onChange={setCash} placeholder="600" width={130} />
        <NumberField label={`${p?.unit === 'Miles' || p?.unit === 'miles' ? 'Miles' : p?.unit === 'Avios' ? 'Avios' : 'Points'} needed`} value={points} onChange={setPoints} placeholder="40,000" width={150} />
        <NumberField label="Award taxes and fees" prefix="$" value={fees} onChange={setFees} placeholder="50" width={150} />
      </View>
      {!cash && !points ? (
        <ThemedText
          type="small"
          style={{ color: Accent, fontWeight: '600' }}
          onPress={() => {
            setCash('600');
            setPoints('40,000');
            setFees('50');
          }}>
          Try an example: a $600 flight for 40,000 points and $50 in fees
        </ThemedText>
      ) : null}
      {r ? (
        <Answer
          big={`${centsLabel(r.cents)} a point · ${VERDICT_TEXT[r.verdict]}`}
          lines={[
            r.value ? `We value ${p ? fullName(p) : 'these'} at about ${centsLabel(r.value)}, so these points are worth about ${dollars(r.pointsWorth ?? 0)} used well.` : '',
            floor && r.cents < floor.cents ? `You can get ${centsLabel(floor.cents)} a point ${floor.how}, which beats this.` : '',
          ].filter(Boolean)}
        />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Fill in the cash price and points to see the value.
        </ThemedText>
      )}
    </ToolCard>
  );
}

type SortKey = 'worth' | 'get' | 'name' | 'ratio';

/** What card points become at each partner, with an optional transfer bonus. Live bonuses apply by themselves. */
export function TransferTool({ start }: { start?: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 520;
  const cards = rewardsPrograms('card');
  const [id, setId] = useState(start ?? 'amex-mr');
  const [amount, setAmount] = useState('50,000');
  const [bonus, setBonus] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'worth', desc: true });
  const [all, setAll] = useState(false);
  const from = rewardsById(id);
  const n = parseAmount(amount);
  const typed = parseAmount(bonus);
  const live = liveBonuses();
  const rows = (from && n > 0 ? transferTable(from, n, 0) : []).map((t) => {
    const liveBonus = live.find((b) => b.from === id && b.to === t.to);
    const pct = Math.max(typed, liveBonus?.bonus ?? 0);
    const get = t.rate === null ? null : Math.floor(n * t.rate * (1 + pct / 100));
    const [ratio, ratioNote] = t.ratio.split(/ \((.*)\)$/);
    const p = partnerOf(t.to);
    return { ...t, get, pct, live: liveBonus && liveBonus.bonus >= typed ? liveBonus : undefined, ratio, ratioNote, p, value: get !== null && POINT_VALUES[t.to] ? worth(t.to, get) : null };
  });
  const dir = sort.desc ? -1 : 1;
  const key = (r: (typeof rows)[number]): number | string =>
    sort.key === 'name' ? r.p.name.toLowerCase() : sort.key === 'ratio' ? (r.rate ?? -1) : sort.key === 'get' ? (r.get ?? -1) : (r.value ?? -1);
  rows.sort((a, b) => {
    const x = key(a);
    const y = key(b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir || (b.value ?? -1) - (a.value ?? -1);
  });
  const shown = all ? rows : rows.slice(0, 8);
  const head = (k: SortKey, label: string, style: object) => {
    const on = sort.key === k;
    return (
      <Pressable
        onPress={() => setSort((s) => (s.key === k ? { key: k, desc: !s.desc } : { key: k, desc: k !== 'name' }))}
        accessibilityRole="button"
        accessibilityLabel={`Sort by ${label}`}
        style={style}>
        <ThemedText type="small" style={[styles.head, { color: on ? theme.text : theme.textSecondary, textAlign: k === 'name' ? 'left' : 'right' }]} numberOfLines={1}>
          {label}
          {on ? (sort.desc ? ' ↓' : ' ↑') : ''}
        </ThemedText>
      </Pressable>
    );
  };
  return (
    <ToolCard title="Transfer calculator" note="What your card points become at each airline and hotel partner.">
      <ProgramTiles programs={cards} value={id} onChange={setId} sub={(c) => `${c.transfers?.length ?? 0} partners`} />
      <View style={pointsStyles.fields}>
        <NumberField label="Points to move" value={amount} onChange={setAmount} width={150} />
        <NumberField label="Extra bonus" suffix="%" value={bonus} onChange={setBonus} placeholder="0" width={120} />
      </View>
      {shown.length ? (
        <View style={{ gap: 2 }}>
          <View style={[styles.row, { borderColor: theme.backgroundSelected, paddingVertical: 4 }]}>
            {head('name', 'Partner', { flex: 1 })}
            {narrow ? null : head('ratio', 'Ratio', styles.ratio)}
            {head('get', 'You get', styles.num)}
            {head('worth', 'Worth', styles.num)}
          </View>
          {shown.map((t) => (
            <View key={t.to} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                {t.p.href ? (
                  <Link href={t.p.href as never} numberOfLines={1} style={{ maxWidth: '100%' }}>
                    <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
                      {t.p.name}
                    </ThemedText>
                  </Link>
                ) : (
                  <ThemedText type="small" numberOfLines={1}>
                    {t.p.name}
                  </ThemedText>
                )}
                {t.live ? (
                  <ThemedText type="small" style={styles.bonusNote} numberOfLines={1}>
                    +{t.live.bonus}% bonus on now · ends {shortDate(t.live.ends)}
                  </ThemedText>
                ) : null}
                {t.ratioNote || narrow ? (
                  <ThemedText type="small" themeColor="textSecondary" style={styles.subNote} numberOfLines={1}>
                    {[narrow ? t.ratio : '', t.ratioNote].filter(Boolean).join(' · ')}
                  </ThemedText>
                ) : null}
              </View>
              {narrow ? null : (
                <ThemedText type="small" themeColor="textSecondary" style={styles.ratio} numberOfLines={1}>
                  {t.ratio}
                </ThemedText>
              )}
              <ThemedText type="smallBold" style={styles.num} numberOfLines={1}>
                {t.get === null ? 'Check rate' : pointsLabel(t.get)}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.num} numberOfLines={1}>
                {t.value !== null ? `≈ ${dollars(t.value)}` : ''}
              </ThemedText>
            </View>
          ))}
          {rows.length > 8 ? (
            <ThemedText type="small" style={{ color: Accent, marginTop: Spacing.two }} onPress={() => setAll((a) => !a)}>
              {all ? 'Show fewer' : `Show all ${rows.length} partners`}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        Live transfer bonuses are added for you. Transfers can’t be undone, so find the seat or room first.
      </ThemedText>
    </ToolCard>
  );
}

/** What the reader's balances are worth: from their wallet, or one typed in. */
export function WorthTool({ start }: { start?: string }) {
  const wallet = useStore(selectMyWallet);
  const mine = (wallet?.points ?? []).filter((b) => b.balance > 0 && POINT_VALUES[b.id] !== undefined);
  const programs = valuedPrograms();
  const [id, setId] = useState(start && POINT_VALUES[start] !== undefined ? start : 'chase-ur');
  const [amount, setAmount] = useState('');
  const n = parseAmount(amount);
  const total = mine.reduce((s, b) => s + worth(b.id, b.balance), 0);
  return (
    <ToolCard title="What your points are worth" note="At our values, used well on flights and hotels.">
      {mine.length ? (
        <View style={{ gap: Spacing.two }}>
          {mine.map((b) => {
            const r = rewardsById(b.id);
            return (
              <View key={b.id} style={styles.mine}>
                {r ? <MarkLogo mark={rewardsMark(r)} size={24} /> : null}
                <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                  {r ? fullName(r) : b.id} · {pointsLabel(b.balance)}
                </ThemedText>
                <ThemedText type="smallBold">{dollars(worth(b.id, b.balance))}</ThemedText>
              </View>
            );
          })}
          <Answer big={`About ${dollars(total)} in points`} lines={['From the balances in your wallet.']} />
        </View>
      ) : null}
      <ProgramPicker label={mine.length ? 'Or try another' : 'Points in'} programs={programs} value={id} onChange={setId} />
      <View style={[pointsStyles.fields, { alignItems: 'flex-end' }]}>
        <NumberField label="Balance" value={amount} onChange={setAmount} placeholder="80,000" width={160} />
        <View style={[styles.chips, { paddingBottom: 6 }]}>
          {['25,000', '50,000', '100,000'].map((a) => (
            <Chip key={a} label={a} selected={amount === a} onPress={() => setAmount(a)} />
          ))}
        </View>
      </View>
      {n > 0 ? <Answer big={`About ${dollars(worth(id, n))}`} lines={[`At ${centsLabel(POINT_VALUES[id])} a point.`]} /> : null}
      {!mine.length ? (
        <Link href="/settings/wallet">
          <ThemedText type="small" style={{ color: Accent }}>
            Add balances to your wallet to see them here →
          </ThemedText>
        </Link>
      ) : null}
    </ToolCard>
  );
}

/** How far to the next tier, and the pace that gets you there by December. */
export function StatusTool({ start }: { start?: string }) {
  const theme = useTheme();
  const programs = statusPrograms();
  const [id, setId] = useState(start ?? 'united');
  const [have, setHave] = useState('');
  const g = STATUS_GOALS[id];
  const n = parseAmount(have);
  const tiers = Object.entries(g?.goals ?? {});
  const top = tiers.length ? tiers[tiers.length - 1][1] : 1;
  const next = tiers.find(([, goal]) => n < goal);
  const monthsLeft = Math.max(1, 12 - new Date().getMonth());
  return (
    <ToolCard title="Status calculator" note="Where you stand this year, and what it takes to reach the next tier.">
      <ProgramPicker label="Program" programs={programs} value={id} onChange={setId} />
      <NumberField label={`Your ${g?.unit ?? 'points'} so far`} value={have} onChange={setHave} placeholder="0" width={180} />
      <View style={{ gap: 6 }}>
        <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
          <View style={[styles.fill, { width: `${Math.min(100, (n / top) * 100)}%` }]} />
          {tiers.map(([name, goal]) => (
            <View key={name} style={[styles.tick, { left: `${(goal / top) * 100}%`, backgroundColor: theme.background }]} />
          ))}
        </View>
        <View style={styles.tierRow}>
          {tiers.map(([name, goal]) => (
            <ThemedText key={name} type="small" themeColor={n >= goal ? undefined : 'textSecondary'} style={n >= goal ? { color: Accent, fontWeight: '700' } : undefined}>
              {n >= goal ? '✓ ' : ''}
              {name} · {pointsLabel(goal)}
            </ThemedText>
          ))}
        </View>
      </View>
      {n > 0 ? (
        next ? (
          <Answer
            big={`${pointsLabel(next[1] - n)} ${g.unit} to ${next[0]}`}
            lines={[`About ${pointsLabel(Math.ceil((next[1] - n) / monthsLeft))} a month to get there by December.`]}
          />
        ) : (
          <Answer big="You’ve reached the top tier" lines={['Nicely done.']} />
        )
      ) : null}
      {g?.note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {g.note}
        </ThemedText>
      ) : null}
    </ToolCard>
  );
}

/** Our point values, in three quiet columns. */
export function ValuesTable() {
  const theme = useTheme();
  const kinds = [
    { kind: 'card' as const, title: 'Card points' },
    { kind: 'airline' as const, title: 'Airlines' },
    { kind: 'hotel' as const, title: 'Hotels' },
  ];
  return (
    <View style={{ gap: Spacing.three }}>
      <Grid minWidth={260} max={3} rowGap={Spacing.three}>
        {kinds.map(({ kind, title }) => (
          <View key={kind} style={{ gap: 2 }}>
            <ThemedText type="smallBold" style={{ marginBottom: Spacing.one }}>
              {title}
            </ThemedText>
            {valuedPrograms()
              .filter((r) => r.kind === kind)
              .sort((a, b) => POINT_VALUES[b.id] - POINT_VALUES[a.id])
              .map((r) => (
                <Link key={r.id} href={`/rewards/${r.id}`} asChild>
                  <Pressable style={StyleSheet.flatten([styles.row, { borderColor: theme.backgroundSelected }])}>
                    <MarkLogo mark={rewardsMark(r)} size={22} />
                    <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                      {fullName(r)}
                    </ThemedText>
                    <ThemedText type="smallBold">{centsLabel(POINT_VALUES[r.id])}</ThemedText>
                  </Pressable>
                </Link>
              ))}
          </View>
        ))}
      </Grid>
      <Link href="/rewards/learn/worth">
        <ThemedText type="small" style={{ color: Accent }}>
          How we think about point values →
        </ThemedText>
      </Link>
    </View>
  );
}

const SPEND_KINDS: SpendKind[] = ['dining', 'groceries', 'gas', 'flights', 'hotels', 'other'];

/** Which card earns the most on one purchase: the reader's wallet cards first, or every card we cover. */
export function BestCardTool() {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const mine = (wallet?.cards ?? []).filter((id) => cardGuide(id));
  const [kind, setKind] = useState<SpendKind>('dining');
  const [amount, setAmount] = useState('100');
  const [scope, setScope] = useState<'mine' | 'all'>(mine.length ? 'mine' : 'all');
  const n = parseAmount(amount);
  const useMine = scope === 'mine' && mine.length > 0;
  const picks = bestCardsFor(kind, n, pointValue, useMine ? mine : undefined).slice(0, useMine ? 20 : 10);
  const top = picks[0];
  const cash = (v: number) => (v < 100 ? `$${v.toFixed(2)}` : dollars(v));
  const name = (id: string) => {
    const c = cardById(id);
    return c ? cardName(c) : id;
  };
  return (
    <ToolCard title="Which card to use" note="Points a dollar × our value a point, for one purchase.">
      <View style={styles.chips}>
        {SPEND_KINDS.map((k) => (
          <Chip key={k} label={SPEND_LABELS[k]} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </View>
      <View style={[pointsStyles.fields, { alignItems: 'flex-end' }]}>
        <NumberField label="Amount" value={amount} onChange={setAmount} prefix="$" placeholder="100" width={140} />
        <View style={[styles.chips, { paddingBottom: 6 }]}>
          {mine.length ? <Chip label={`My cards (${mine.length})`} selected={useMine} onPress={() => setScope('mine')} /> : null}
          <Chip label="Every card we cover" selected={!useMine} onPress={() => setScope('all')} />
        </View>
      </View>
      {top && n > 0 ? (
        <Answer
          big={`${name(top.g.id)}: about ${cash(top.value)} back`}
          lines={[`${top.rate}x on ${SPEND_LABELS[kind].toLowerCase()} = ${pointsLabel(top.points)} points, worth about ${top.pct.toFixed(1)}% of what you spend at ${centsLabel(top.cents)} a point.${kind === 'flights' || kind === 'hotels' ? ' Airline and hotel cards earn this only with their own brand.' : ''}`]}
        />
      ) : null}
      {n > 0 ? (
        <View>
          {picks.map((p, i) => (
            <Link key={p.g.id} href={cardGuideHref(p.g.id)} asChild>
              <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.row, { borderColor: theme.backgroundSelected }])}>
                <ThemedText type="small" themeColor="textSecondary" style={{ width: 22 }}>
                  {i + 1}
                </ThemedText>
                <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                  {name(p.g.id)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.ratio}>
                  {p.rate}x
                </ThemedText>
                <ThemedText type="smallBold" style={styles.num}>
                  {cash(p.value)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
                  {p.pct.toFixed(1)}%
                </ThemedText>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : null}
      {!mine.length ? (
        <Link href="/settings/wallet">
          <ThemedText type="small" style={{ color: Accent }}>
            Add your cards to your wallet to rank just yours →
          </ThemedText>
        </Link>
      ) : null}
    </ToolCard>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  ratio: { width: 56, textAlign: 'right' },
  head: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  bonusNote: { color: Accent, fontSize: 12, lineHeight: 15, fontWeight: '600' },
  subNote: { fontSize: 12, lineHeight: 15 },
  num: { width: 72, textAlign: 'right' },
  mine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  track: { height: 10, borderRadius: 999, overflow: 'hidden', position: 'relative' },
  fill: { height: '100%', backgroundColor: Accent, borderRadius: 999 },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1 },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 2 },
});
