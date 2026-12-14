import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { Answer, NumberField, parseAmount, pointsStyles, ProgramPicker, ToolCard } from '@/components/points-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, Grid, Screen } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  centsLabel,
  dollars,
  POINT_FLOORS,
  POINT_VALUES,
  pointsLabel,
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
import { PointsUpsell } from '@/components/upgrade-card';
import { usePointsAccess } from '@/lib/plan-gates';

/**
 * Points tools: four small calculators (is this redemption worth it, what transfers give you, what your
 * points are worth, how far you are from status) and our table of point values. All on bundled data.
 * `?program=<rewards id>` preselects a program, from a guide page.
 */
function PointsToolsScreenBody() {
  const { program } = useLocalSearchParams<{ program?: string }>();
  const start = rewardsById(program);
  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← Rewards
        </ThemedText>
      </Link>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title">Points tools</ThemedText>
        <ThemedText themeColor="textSecondary">Quick answers before you book with points or move them.</ThemedText>
      </View>
      <Grid minWidth={420} max={2} rowGap={Spacing.three}>
        <ValueTool start={start} />
        <TransferTool start={start?.kind === 'card' ? start.id : undefined} />
        <WorthTool />
        <StatusTool start={start && STATUS_GOALS[start.id] ? start.id : undefined} />
      </Grid>
      <ValuesTable />
    </Screen>
  );
}

/** Cents a point for a redemption, against our value for the program. */
function ValueTool({ start }: { start: RewardsProgram | null }) {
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

/** What card points become at each partner, with an optional transfer bonus. */
function TransferTool({ start }: { start?: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 520;
  const cards = rewardsPrograms('card');
  const [id, setId] = useState(start ?? 'amex-mr');
  const [amount, setAmount] = useState('50,000');
  const [bonus, setBonus] = useState('');
  const from = rewardsById(id);
  const n = parseAmount(amount);
  const rows = from && n > 0 ? transferTable(from, n, parseAmount(bonus)) : [];
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <ToolCard title="Transfer calculator" note="What your card points become at each airline and hotel partner.">
      <View style={styles.chips}>
        {cards.map((c) => (
          <Chip key={c.id} label={c.name} selected={c.id === id} onPress={() => setId(c.id)} />
        ))}
      </View>
      <View style={pointsStyles.fields}>
        <NumberField label="Points to move" value={amount} onChange={setAmount} width={150} />
        <NumberField label="Transfer bonus" suffix="%" value={bonus} onChange={setBonus} placeholder="0" width={120} />
      </View>
      {shown.length ? (
        <View style={{ gap: 2 }}>
          {shown.map((t) => {
            const p = partnerOf(t.to);
            const value = t.get !== null && POINT_VALUES[t.to] ? worth(t.to, t.get) : null;
            return (
              <View key={t.to} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
                {p.href ? (
                  <Link href={p.href as never} style={{ flex: 1 }}>
                    <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
                      {p.name}
                    </ThemedText>
                  </Link>
                ) : (
                  <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                    {p.name}
                  </ThemedText>
                )}
                {narrow ? null : (
                  <ThemedText type="small" themeColor="textSecondary" style={styles.ratio}>
                    {t.ratio}
                  </ThemedText>
                )}
                <ThemedText type="smallBold" style={styles.num} numberOfLines={1}>
                  {t.get === null ? 'Check rate' : pointsLabel(t.get)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.num} numberOfLines={1}>
                  {value !== null ? `≈ ${dollars(value)}` : ''}
                </ThemedText>
              </View>
            );
          })}
          {rows.length > 8 ? (
            <ThemedText type="small" style={{ color: Accent, marginTop: Spacing.two }} onPress={() => setAll((a) => !a)}>
              {all ? 'Show fewer' : `Show all ${rows.length} partners`}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        Transfers can’t be undone. Find the seat or room first.
      </ThemedText>
    </ToolCard>
  );
}

/** What the reader's balances are worth: from their wallet, or one typed in. */
function WorthTool() {
  const wallet = useStore(selectMyWallet);
  const mine = (wallet?.points ?? []).filter((b) => b.balance > 0 && POINT_VALUES[b.id] !== undefined);
  const programs = valuedPrograms();
  const [id, setId] = useState('chase-ur');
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
      <NumberField label="Balance" value={amount} onChange={setAmount} placeholder="80,000" width={160} />
      {n > 0 ? <Answer big={`About ${dollars(worth(id, n))}`} lines={[`At ${centsLabel(POINT_VALUES[id])} a point.`]} /> : null}
      {!mine.length ? (
        <Link href="/wallet">
          <ThemedText type="small" style={{ color: Accent }}>
            Add balances to your wallet to see them here →
          </ThemedText>
        </Link>
      ) : null}
    </ToolCard>
  );
}

/** How far to the next tier, and the pace that gets you there by December. */
function StatusTool({ start }: { start?: string }) {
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
function ValuesTable() {
  const theme = useTheme();
  const kinds = [
    { kind: 'card' as const, title: 'Card points' },
    { kind: 'airline' as const, title: 'Airlines' },
    { kind: 'hotel' as const, title: 'Hotels' },
  ];
  return (
    <CitySection title="What points are worth" note="Our own cautious values, December 2026: what a point usually gets when it’s used well. Not a promise, and a great award can be worth much more.">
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
    </CitySection>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  ratio: { width: 44, textAlign: 'right' },
  num: { width: 72, textAlign: 'right' },
  mine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  track: { height: 10, borderRadius: 999, overflow: 'hidden', position: 'relative' },
  fill: { height: '100%', backgroundColor: Accent, borderRadius: 999 },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1 },
  tierRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 2 },
});

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function PointsToolsScreen() {
  const access = usePointsAccess();
  if (access) return <PointsToolsScreenBody />;
  return (
    <Screen>
      <ThemedText type="title">Points tools</ThemedText>
      {access === false ? <PointsUpsell /> : null}
    </Screen>
  );
}
