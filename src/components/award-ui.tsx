import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { LookLink } from '@/components/look-group';
import { ThemedText } from '@/components/themed-text';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openExternal, type AwardIdea } from '@/lib/award-ideas';
import { fullName, rewardsById, rewardsHref, rewardsIcon, rewardsMark, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf, statusIn } from '@/lib/wallet';

/** Points pieces: an award idea card, an award search tool tile and a program tile (Flights → Points, /rewards). */

export function IdeaCard({ idea, mine }: { idea: AwardIdea; mine: Set<string> }) {
  const theme = useTheme();
  const p = rewardsById(idea.program);
  const into = transfersInto(idea.program);
  const yours = into.filter((t) => mine.has(t.from.id));
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.head}>
        <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
          {idea.route}
        </ThemedText>
        <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">{idea.cabin}</ThemedText>
        </View>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 23 }}>
        {idea.title}
      </ThemedText>
      {idea.price ? (
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {idea.price}
        </ThemedText>
      ) : null}
      <ThemedText type="small" style={{ lineHeight: 20 }}>
        {idea.why}
      </ThemedText>
      {idea.tip ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ lineHeight: 20 }}>
          {idea.tip}
        </ThemedText>
      ) : null}
      <View style={{ flex: 1 }} />
      {into.length ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {yours.length ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              {`Your ${yours.map((t) => t.from.name).join(', ')} ${yours.length > 1 ? 'move' : 'moves'} here. `}
            </ThemedText>
          ) : null}
          {`Points from ${into.map((t) => `${shortBank(t.from.id)} ${t.ratio}`).join(' · ')}`}
        </ThemedText>
      ) : null}
      {p ? (
        <Link href={rewardsHref(p.id)} asChild>
          <Pressable style={styles.program}>
            <MarkLogo mark={rewardsMark(p)} size={24} />
            <ThemedText type="small" style={{ color: Accent, flex: 1 }} numberOfLines={1}>
              {fullName(p)} guide →
            </ThemedText>
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

export function ToolTile({ name, note, url }: { name: string; note: string; url: string }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={() => openExternal(url)} style={[styles.tool, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {name} ↗
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {note}
      </ThemedText>
    </Pressable>
  );
}

/** A rewards program: logo, name, and "Yours" (with status) when it's in the reader's wallet. */
export function RewardsTile({ r }: { r: RewardsProgram }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const status = wallet ? statusIn(wallet, r.id) : undefined;
  const holds = r.kind === 'card' ? !!wallet && currenciesOf(wallet).some((c) => c.id === r.id) : !!status;
  return (
    <LookLink href={rewardsHref(r.id)} look={{ kind: 'rewards', id: r.id, name: r.name, by: r.by, unit: r.unit, programKind: r.kind, summary: r.summary, uses: r.uses.slice(0, 3) }}>
      <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
        <MarkLogo mark={rewardsIcon(r)} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
            {r.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {r.by}
            {holds ? <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>{status && status !== 'member' ? ` · Yours · ${status}` : ' · Yours'}</ThemedText> : null}
          </ThemedText>
        </View>
      </Pressable>
    </LookLink>
  );
}

/**
 * An award idea, compact: the program's logo, the idea, its points line and the route and cabin. Opens
 * the program's guide, which has the detail.
 */
export function IdeaTile({ idea }: { idea: AwardIdea }) {
  const theme = useTheme();
  const p = rewardsById(idea.program);
  const body = (
    <Pressable style={StyleSheet.flatten([styles.ideaTile, { borderColor: theme.backgroundSelected }])}>
      {p ? <MarkLogo mark={rewardsMark(p)} size={32} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {idea.title}
        </ThemedText>
        {idea.price ? (
          <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
            {idea.price}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[idea.route, idea.cabin === 'Any' ? '' : idea.cabin].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </Pressable>
  );
  return p ? (
    <Link href={rewardsHref(p.id)} asChild>
      {body}
    </Link>
  ) : (
    body
  );
}

const SHORT: Record<string, string> = { 'amex-mr': 'Amex', 'chase-ur': 'Chase', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };
const shortBank = (id: string) => SHORT[id] ?? id;

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  program: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 4, height: '100%' },
  ideaTile: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three, height: '100%' },
  tool: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4, height: '100%' },
});
