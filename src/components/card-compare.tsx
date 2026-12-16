import { Link } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { CardTile } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cardGuideHref, cardName, SPEND_PROFILE, type CardGuide } from '@/lib/card-guides';
import { openApply } from '@/lib/card-links';
import { dollars } from '@/lib/points';
import { fullName, rewardsById } from '@/lib/rewards';
import type { CardProduct } from '@/lib/wallet';

/**
 * Compare 2 to 4 cards picked on the Cards tab: one column per card, a row per fact, with the best
 * value in each row highlighted and rows where every card is the same marked as such.
 */

export type CompareRow = { g: CardGuide; card: CardProduct; fee: number; offerWorth: number | null; offerText: string | null; yearValue: number | null; lounges: boolean };

export const MAX_COMPARE = 4;

type Line = { label: string; cells: string[]; scores?: (number | null)[]; better?: 'high' | 'low'; note?: string };

/** Scroll the page to the compare section (web). */
export function scrollToCompare() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  document.getElementById('compare-cards')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function CardCompare({ rows, onRemove, onPreset }: { rows: CompareRow[]; onRemove: (id: string) => void; onPreset: (ids: string[]) => void }) {
  const theme = useTheme();
  const width = useWindowDimensions().width;
  const narrow = width < 700;
  if (rows.length < 2) return <ComparePresets count={rows.length} onPreset={onPreset} />;

  const lines: Line[] = [
    { label: 'Yearly fee', cells: rows.map((r) => (r.fee ? dollars(r.fee) : 'None')), scores: rows.map((r) => r.fee), better: 'low' },
    {
      label: 'Welcome offer',
      cells: rows.map((r) => (r.offerText ? `${r.offerText}${r.offerWorth ? ` (≈ ${dollars(r.offerWorth)})` : ''}` : 'Check the issuer')),
      scores: rows.map((r) => r.offerWorth),
      better: 'high',
    },
    {
      label: 'Earning, less fee',
      cells: rows.map((r) => (r.yearValue !== null ? dollars(r.yearValue - r.fee) : '–')),
      scores: rows.map((r) => (r.yearValue !== null ? r.yearValue - r.fee : null)),
      better: 'high',
      note: 'A year of the same $30,000 spending, before credits',
    },
    ...SPEND_PROFILE.map((s) => ({
      label: s.label,
      cells: rows.map((r) => `${r.g.rates[s.kind]}x`),
      scores: rows.map((r) => r.g.rates[s.kind]),
      better: 'high' as const,
    })),
    { label: 'Lounges', cells: rows.map((r) => (r.lounges ? 'Yes' : 'No')), scores: rows.map((r) => (r.lounges ? 1 : 0)), better: 'high' },
    { label: 'Points go to', cells: rows.map((r) => programLabel(r.g.program)) },
    { label: 'Credits', cells: rows.map((r) => (r.g.credits.length ? r.g.credits.map((c) => c.title).join(' · ') : 'None')) },
    { label: 'Best for', cells: rows.map((r) => r.g.bestFor) },
  ];

  const labelW = narrow ? 104 : 150;
  const colW = narrow ? 170 : Math.max(200, Math.min(300, Math.floor((Math.min(width, 1240) - 120 - labelW) / rows.length)));
  const table = (
    <View>
      <View style={[styles.line, { borderColor: theme.backgroundSelected }]}>
        <View style={{ width: labelW }} />
        {rows.map((r) => (
          <View key={r.g.id} style={[styles.headCell, { width: colW }]}>
            <Link href={cardGuideHref(r.g.id)} asChild>
              <Pressable accessibilityRole="link" style={{ gap: Spacing.two }}>
                <CardTile card={r.card} width={narrow ? 120 : 150} />
                <ThemedText type="smallBold" numberOfLines={2} style={{ fontSize: 15 }}>
                  {cardName(r.card)}
                </ThemedText>
              </Pressable>
            </Link>
            <View style={styles.headActions}>
              <Button label="Apply ↗" size="sm" onPress={() => openApply(r.g.id, r.g.site)} />
              <ThemedText type="small" themeColor="textSecondary" onPress={() => onRemove(r.g.id)} accessibilityRole="button" accessibilityLabel={`Remove ${cardName(r.card)}`}>
                Remove
              </ThemedText>
            </View>
          </View>
        ))}
      </View>
      {lines.map((l) => {
        const best = bestOf(l);
        const same = l.cells.every((c) => c === l.cells[0]);
        return (
          <View key={l.label} style={[styles.line, { borderColor: theme.backgroundSelected }]}>
            <View style={{ width: labelW, paddingRight: Spacing.two }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
                {l.label}
              </ThemedText>
              {same ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.tiny}>
                  Same on all
                </ThemedText>
              ) : l.note ? (
                <ThemedText type="small" themeColor="textSecondary" style={styles.tiny}>
                  {l.note}
                </ThemedText>
              ) : null}
            </View>
            {l.cells.map((c, i) => {
              const top = !same && best.has(i);
              return (
                <View key={rows[i].g.id} style={[styles.cell, { width: colW }, top && { backgroundColor: `${Accent}1a` }]}>
                  <ThemedText type="small" style={top ? { color: Accent, fontWeight: '700' } : same ? { color: theme.textSecondary } : undefined}>
                    {c}
                  </ThemedText>
                  {top ? <ThemedText style={styles.best}>BEST</ThemedText> : null}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
  return (
    <View style={{ gap: Spacing.two }}>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ paddingBottom: Spacing.two }}>
        {table}
      </ScrollView>
      <ThemedText type="small" themeColor="textSecondary">
        Highlighted: the best of the cards you picked on that line. Multipliers are points (or cents back) a dollar; co-brand cards earn their top rate with their own airline or hotel.
      </ThemedText>
    </View>
  );
}

const PRESETS: { label: string; ids: string[] }[] = [
  { label: 'Premium cards with lounges', ids: ['amex-platinum', 'chase-sapphire-reserve', 'capital-one-venture-x'] },
  { label: 'Starter travel cards under $100', ids: ['chase-sapphire-preferred', 'capital-one-venture', 'citi-strata-premier'] },
  { label: 'Everyday dining and groceries', ids: ['amex-gold', 'chase-sapphire-preferred', 'bilt'] },
  { label: 'Hotel cards with a free night', ids: ['world-of-hyatt', 'marriott-boundless', 'ihg-premier', 'hilton-surpass'] },
];

function ComparePresets({ count, onPreset }: { count: number; onPreset: (ids: string[]) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.empty, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">{count === 1 ? 'Pick one more card to compare' : 'Pick 2 to 4 cards with “Compare” on each card, or start with one of these:'}</ThemedText>
      <View style={styles.presets}>
        {PRESETS.map((p) => (
          <Pressable
            key={p.label}
            onPress={() => onPreset(p.ids)}
            accessibilityRole="button"
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.preset, { borderColor: theme.backgroundSelected, backgroundColor: hovered ? theme.backgroundElement : theme.background }]}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              {p.label}
            </ThemedText>
            <ThemedText type="small" style={{ color: Accent }}>
              Compare →
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function programLabel(id: string) {
  const r = rewardsById(id);
  return r ? fullName(r) : id;
}

function bestOf(l: Line): Set<number> {
  if (!l.scores || !l.better) return new Set();
  const vals = l.scores.map((v) => (v === null ? null : v));
  const real = vals.filter((v): v is number => v !== null);
  if (real.length < 2) return new Set();
  const target = l.better === 'high' ? Math.max(...real) : Math.min(...real);
  if (real.every((v) => v === target)) return new Set();
  return new Set(vals.flatMap((v, i) => (v === target ? [i] : [])));
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 2 },
  headCell: { padding: Spacing.two, gap: Spacing.two, justifyContent: 'space-between' },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  cell: { padding: Spacing.two, borderRadius: 8, gap: 2 },
  best: { fontSize: 10, lineHeight: 12, fontWeight: '800', letterSpacing: 0.6, color: Accent },
  tiny: { fontSize: 11, lineHeight: 14 },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  preset: { borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, gap: 2, flexGrow: 1, flexBasis: 220 },
});
