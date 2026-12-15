import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { CitySection } from '@/components/city-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { BankPrograms } from '@/components/rewards-hub';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen, Segmented } from '@/components/ui';
import { CardTile } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES, CARD_KIND_LABELS, cardCents, cardGuideHref, cardName, feeDollars, hasLounges, SPEND_TOTAL, yearSum, type CardGuide, type CardKind } from '@/lib/card-guides';
import { anyPartnerCards, openApply, PARTNER_NOTE } from '@/lib/card-links';
import { currentOffer, offerValue } from '@/lib/card-offers';
import { usePageMeta } from '@/lib/page-meta';
import { dollars, pointValue } from '@/lib/points';
import { selectMyWallet, useStore } from '@/lib/store';
import { CARDS, type CardProduct } from '@/lib/wallet';

type Kind = 'all' | CardKind;
type Fee = 'any' | 'none' | 'low' | 'mid' | 'premium';
type Sort = 'offer' | 'earning' | 'fee';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'all', label: 'All cards' },
  { value: 'bank', label: CARD_KIND_LABELS.bank },
  { value: 'airline', label: CARD_KIND_LABELS.airline },
  { value: 'hotel', label: CARD_KIND_LABELS.hotel },
  { value: 'cash', label: CARD_KIND_LABELS.cash },
];
const FEES: { value: Fee; label: string; test: (n: number) => boolean }[] = [
  { value: 'any', label: 'Any fee', test: () => true },
  { value: 'none', label: 'No fee', test: (n) => n === 0 },
  { value: 'low', label: 'Up to $150', test: (n) => n <= 150 },
  { value: 'mid', label: '$150–$400', test: (n) => n > 150 && n <= 400 },
  { value: 'premium', label: 'Premium', test: (n) => n > 400 },
];

type Row = { g: CardGuide; card: CardProduct; fee: number; offerWorth: number | null; offerText: string | null; yearValue: number | null; lounges: boolean };

/**
 * Explore → Rewards → Cards: every card we have a guide for, side by side. Filter by kind, fee and
 * lounges; sort by welcome offer value, a year of earning on the same $30,000 of spending, or fee.
 * Each row links to the full guide and has its own Apply button.
 */
export default function CompareCardsScreen() {
  usePageMeta({
    title: 'Compare travel credit cards',
    description: `Compare ${CARD_GUIDES.length} travel credit cards side by side: yearly fee, today’s welcome offer, what a year of spending earns, lounges and who each one suits.`,
  });
  const { width } = useWindowDimensions();
  const wallet = useStore(selectMyWallet);
  const [kind, setKind] = useState<Kind>('all');
  const [fee, setFee] = useState<Fee>('any');
  const [lounges, setLounges] = useState(false);
  const [sort, setSort] = useState<Sort>('offer');

  const rows = useMemo<Row[]>(
    () =>
      CARD_GUIDES.map((g) => {
        const card = CARDS.find((c) => c.id === g.id)!;
        const cents = cardCents(g, pointValue(g.program));
        const offer = currentOffer(g.id);
        const year = yearSum(g, cents);
        return {
          g,
          card,
          fee: feeDollars(g),
          offerWorth: offer ? offerValue(offer, cents) : null,
          offerText: offer ? `${offer.upTo ? 'Up to ' : ''}${offer.bonus}` : null,
          yearValue: year.value !== undefined ? year.value : null,
          lounges: hasLounges(g),
        };
      }).filter((r) => !!r.card),
    [],
  );

  const shown = useMemo(() => {
    const feeTest = FEES.find((f) => f.value === fee)!.test;
    const list = rows.filter((r) => (kind === 'all' || r.g.kind === kind) && feeTest(r.fee) && (!lounges || r.lounges));
    const net = (r: Row) => (r.yearValue ?? 0) - r.fee;
    return [...list].sort((a, b) =>
      sort === 'fee' ? a.fee - b.fee || net(b) - net(a) : sort === 'earning' ? net(b) - net(a) : (b.offerWorth ?? (b.offerText ? 1 : 0)) - (a.offerWorth ?? (a.offerText ? 1 : 0)),
    );
  }, [rows, kind, fee, lounges, sort]);

  return (
    <Screen>
      <RewardsTabs active="cards" intro={`${CARD_GUIDES.length} travel cards, side by side. Every card has a full guide: our take, what it earns, the fee against the credits, and how it compares.`} />

      <CitySection title="Bank points" note="The flexible points travel cards earn. They move to many airlines and hotels, so they’re worth more than a single airline’s miles.">
        <BankPrograms />
      </CitySection>

      <View style={{ gap: Spacing.two }}>
        <ThemedText type="subtitle">Every card</ThemedText>
        <FilterRow>
          {KINDS.map((k) => (
            <Pill key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
          ))}
        </FilterRow>
        <FilterRow>
          {FEES.map((f) => (
            <Pill key={f.value} label={f.label} selected={fee === f.value} onPress={() => setFee(f.value)} />
          ))}
          <Pill label="Lounges" selected={lounges} onPress={() => setLounges((v) => !v)} />
        </FilterRow>
        <View style={styles.sortRow}>
          <ThemedText type="small" themeColor="textSecondary">
            {shown.length} card{shown.length === 1 ? '' : 's'} · Sort by
          </ThemedText>
          <Segmented
            small
            accessibilityLabel="Sort cards"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'offer', label: 'Offer' },
              { value: 'earning', label: 'Earning' },
              { value: 'fee', label: 'Fee' },
            ]}
          />
        </View>
      </View>

      <View style={{ gap: Spacing.three }}>
        {shown.map((r) => (
          <CardRow key={r.g.id} r={r} wide={width >= 820} held={!!wallet?.cards.includes(r.g.id)} />
        ))}
        {shown.length === 0 ? <ThemedText themeColor="textSecondary">No cards match those filters.</ThemedText> : null}
      </View>

      {shown.length > 1 ? (
        <CitySection title="Side by side" note={`“Earning, less fee” is what ${dollars(SPEND_TOTAL)} of everyday spending earns in a year at our point values, minus the fee, before credits and offers. Premium cards look worse here because their value is in credits and lounges.`}>
          <InfoTable
            head={['Card', 'Fee', 'Welcome offer', 'Earning, less fee', 'Lounges']}
            rows={shown.map((r) => [`[${cardName(r.card)}](${cardGuideHref(r.g.id)})`, r.fee ? dollars(r.fee) : 'None', r.offerText ?? 'Check', r.yearValue !== null ? dollars(r.yearValue - r.fee) : '–', r.lounges ? 'Yes' : '–'])}
          />
        </CitySection>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        Offers checked December 2026 and hidden once they end or our check gets old. Fees, credits and offers change, so check the issuer&apos;s page before you apply.
        {anyPartnerCards() ? ` ${PARTNER_NOTE}` : ' We don’t earn anything from these links today, and our guides are written the same way either way.'}
      </ThemedText>
    </Screen>
  );
}

function CardRow({ r, wide, held }: { r: Row; wide: boolean; held: boolean }) {
  const theme = useTheme();
  const { g, card } = r;
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }, wide && styles.rowWide]}>
      <Link href={cardGuideHref(g.id)} asChild>
        <Pressable style={styles.rowMain} accessibilityRole="link" accessibilityLabel={`${cardName(card)} guide`}>
          <CardTile card={card} width={wide ? 128 : 104} held={held} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {CARD_KIND_LABELS[g.kind]} · {card.issuer}
            </ThemedText>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              {cardName(card)}
            </ThemedText>
            <ThemedText type="small" numberOfLines={2}>
              {g.bestFor}
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      <View style={[styles.facts, wide && styles.factsWide]}>
        <Fact label="Yearly fee" value={r.fee ? dollars(r.fee) : 'None'} />
        <Fact label="Welcome offer" value={r.offerText ?? 'Check'} accent={!!r.offerText} note={r.offerWorth ? `≈ ${dollars(r.offerWorth)}` : undefined} />
        <Fact label="Earning, less fee" value={r.yearValue !== null ? dollars(r.yearValue - r.fee) : '–'} note="before credits" />
        <Fact label="Lounges" value={r.lounges ? 'Yes' : 'No'} />
      </View>
      <View style={[styles.actions, wide && styles.actionsWide]}>
        <Button label="Apply ↗" size="sm" onPress={() => openApply(g.id, g.site)} />
        <Link href={cardGuideHref(g.id)} asChild>
          <Pressable accessibilityRole="link">
            <ThemedText type="small" style={{ color: Accent }}>
              Read the guide →
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

function Fact({ label, value, note, accent }: { label: string; value: string; note?: string; accent?: boolean }) {
  return (
    <View style={styles.fact}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={accent ? { color: Accent } : undefined} numberOfLines={2}>
        {value}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  row: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  rowWide: { flexDirection: 'row', alignItems: 'center' },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flex: 1.4, minWidth: 0 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  factsWide: { flex: 1.6, flexWrap: 'nowrap' },
  fact: { minWidth: 96, flex: 1, gap: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  actionsWide: { flexDirection: 'column', alignItems: 'flex-end', gap: Spacing.two, minWidth: 120 },
});
