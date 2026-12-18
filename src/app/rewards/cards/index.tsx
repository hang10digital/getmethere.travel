import { Link } from 'expo-router';
import { cloneElement, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CardCompare, MAX_COMPARE, scrollToCompare } from '@/components/card-compare';
import { CitySection } from '@/components/city-ui';
import { HoverHint } from '@/components/hover-hint';
import { LineIcon } from '@/components/line-icon';
import { CompareShelf } from '@/components/compare-shelf';
import { LookGroup, useLookPress } from '@/components/look-group';
import { FilterBar, SingleSelect } from '@/components/explore-ui';
import { BankPrograms } from '@/components/rewards-hub';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { CardTile, MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES, CARD_KIND_LABELS, cardCents, cardGuideHref, cardName, feeDollars, hasLounges, SPEND_TOTAL, yearSum, type CardGuide, type CardKind, type SpendKind } from '@/lib/card-guides';
import { loadRewardsStats, type RewardsStat } from '@/lib/api';
import { anyPartnerCards, openApply, PARTNER_NOTE } from '@/lib/card-links';
import { currentOffer, offerValue } from '@/lib/card-offers';
import { rewardsById, rewardsMark } from '@/lib/rewards';
import { usePageMeta } from '@/lib/page-meta';
import { dollars, pointValue } from '@/lib/points';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import { CARDS, type CardProduct } from '@/lib/wallet';

type Kind = 'all' | CardKind;
type Fee = 'any' | 'none' | 'low' | 'mid' | 'premium';
type Sort = 'offer' | 'earning' | 'fee' | 'popular' | 'votes';

const KIND_ICON: Record<CardKind, React.ComponentProps<typeof LineIcon>['name']> = { bank: 'globe', cash: 'banknote', airline: 'plane', hotel: 'bed' };

const SORTS: { value: Sort; label: string }[] = [
  { value: 'offer', label: 'Best offer' },
  { value: 'earning', label: 'Most earning' },
  { value: 'fee', label: 'Lowest fee' },
  { value: 'popular', label: 'In most wallets' },
  { value: 'votes', label: 'Top voted' },
];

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

type BestFor = 'any' | 'beginners' | 'business' | 'dining' | 'groceries' | 'gas' | 'everything' | 'bags' | 'hotels' | 'luxury';

/**
 * "Best for" picks, the way TPG, NerdWallet and others group cards (first card, business, dining, groceries,
 * gas, flat-rate, airline bags, hotel status, premium perks), worked out from each guide's own numbers so they
 * stay right as rates change. A spending pick needs that spend to earn more than the card's base rate and at
 * least 3¢ a dollar at our point values (`back` = cents a dollar).
 */
const BEST_FOR: { value: BestFor; label: string; test: (r: Row) => boolean }[] = [
  { value: 'any', label: 'Anything', test: () => true },
  { value: 'beginners', label: 'First travel card', test: (r) => r.fee <= 100 && !r.business && (r.g.kind === 'bank' || r.g.kind === 'cash') },
  { value: 'business', label: 'Business owners', test: (r) => r.business },
  { value: 'dining', label: 'Eating out', test: (r) => r.g.rates.dining > r.g.rates.other && r.back.dining >= 3 },
  { value: 'groceries', label: 'Groceries', test: (r) => r.g.rates.groceries > r.g.rates.other && r.back.groceries >= 3 },
  { value: 'gas', label: 'Gas', test: (r) => r.g.rates.gas > r.g.rates.other && r.back.gas >= 3 },
  { value: 'everything', label: 'Everything else (flat rate)', test: (r) => r.back.other >= 2 },
  { value: 'bags', label: 'Free checked bags', test: (r) => r.g.perks.some((p) => /checked bag/i.test(p.title)) },
  { value: 'hotels', label: 'Hotel status and free nights', test: (r) => r.g.kind === 'hotel' || r.g.perks.some((p) => /hotel status|free night/i.test(p.title)) },
  { value: 'luxury', label: 'Lounges and premium perks', test: (r) => r.lounges && r.fee > 400 },
];

type Row = { g: CardGuide; card: CardProduct; business: boolean; back: Record<SpendKind, number>; fee: number; offerWorth: number | null; offerText: string | null; yearValue: number | null; lounges: boolean };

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
  const me = useStore(selectCurrentUser);
  const [bestFor, setBestFor] = useState<BestFor>('any');
  const [kind, setKind] = useState<Kind>('all');
  const [fee, setFee] = useState<Fee>('any');
  const [issuer, setIssuer] = useState('all');
  const [lounges, setLounges] = useState(false);
  const [sort, setSort] = useState<Sort>('offer');
  const [picked, setPicked] = useState<string[]>([]);
  const [stats, setStats] = useState<Map<string, RewardsStat>>(() => new Map());
  useEffect(() => {
    let live = true;
    loadRewardsStats('card', CARD_GUIDES.map((g) => g.id)).then((m) => live && setStats(m));
    return () => {
      live = false;
    };
  }, []);
  const theme = useTheme();
  const filtered = bestFor !== 'any' || kind !== 'all' || issuer !== 'all' || fee !== 'any' || lounges;
  const clearFilters = () => {
    setBestFor('any');
    setKind('all');
    setIssuer('all');
    setFee('any');
    setLounges(false);
  };
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_COMPARE ? p : [...p, id]));

  const rows = useMemo<Row[]>(
    () =>
      CARD_GUIDES.map((g) => {
        const card = CARDS.find((c) => c.id === g.id)!;
        const cents = cardCents(g, pointValue(g.program));
        const offer = currentOffer(g.id);
        const year = yearSum(g, cents);
        const back = Object.fromEntries(Object.entries(g.rates).map(([k, rate]) => [k, rate * (cents ?? 0)])) as Record<SpendKind, number>;
        return {
          g,
          card,
          business: !!card && /business|\bink\b/i.test(card.name),
          back,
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
    const forTest = BEST_FOR.find((b) => b.value === bestFor)!.test;
    const list = rows.filter((r) => forTest(r) && (kind === 'all' || r.g.kind === kind) && (issuer === 'all' || r.card.issuer === issuer) && feeTest(r.fee) && (!lounges || r.lounges));
    const net = (r: Row) => (r.yearValue ?? 0) - r.fee;
    const held = (r: Row) => stats.get(r.g.id)?.holders ?? 0;
    const score = (r: Row) => (stats.get(r.g.id)?.ups ?? 0) - (stats.get(r.g.id)?.downs ?? 0);
    return [...list].sort((a, b) =>
      sort === 'popular'
        ? held(b) - held(a) || net(b) - net(a)
        : sort === 'votes'
          ? score(b) - score(a) || held(b) - held(a)
          : sort === 'fee' ? a.fee - b.fee || net(b) - net(a) : sort === 'earning' ? net(b) - net(a) : (b.offerWorth ?? (b.offerText ? 1 : 0)) - (a.offerWorth ?? (a.offerText ? 1 : 0)),
    );
  }, [rows, bestFor, kind, issuer, fee, lounges, sort, stats]);

  const issuers = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of rows) count.set(r.card.issuer, (count.get(r.card.issuer) ?? 0) + 1);
    return [{ value: 'all', label: 'All issuers' }, ...[...count.keys()].sort().map((i) => ({ value: i, label: `${i} (${count.get(i)})` }))];
  }, [rows]);

  const pickedRows = picked.map((id) => rows.find((r) => r.g.id === id)).filter((r): r is Row => !!r);

  return (
    <Screen
      overlay={
        picked.length ? (
          <View style={[styles.bar, !me && { bottom: 96 }]} pointerEvents="box-none">
            <View style={[styles.barInner, { backgroundColor: theme.text }]}>
              <ThemedText type="small" style={{ color: theme.background, fontWeight: '600' }}>
                {picked.length} of {MAX_COMPARE} picked{picked.length < 2 ? ': pick one more' : ''}
              </ThemedText>
              {picked.length >= 2 ? (
                <Pressable onPress={scrollToCompare} accessibilityRole="button" style={styles.barBtn}>
                  <ThemedText type="small" style={{ color: '#fff', fontWeight: '700' }}>
                    Compare ↓
                  </ThemedText>
                </Pressable>
              ) : null}
              <ThemedText type="small" style={{ color: theme.background, opacity: 0.7 }} onPress={() => setPicked([])} accessibilityRole="button">
                Clear
              </ThemedText>
            </View>
          </View>
        ) : null
      }>
      <RewardsTabs active="cards" intro={`${CARD_GUIDES.length} travel cards, side by side. Every card has a full guide: our take, what it earns, the fee against the credits, and how it compares.`} />

      <CitySection title="Bank points" note="The flexible points travel cards earn. They move to many airlines and hotels, so they’re worth more than a single airline’s miles.">
        <BankPrograms />
      </CitySection>

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle">Every card</ThemedText>
        <FilterBar
          count={shown.length}
          noun={['card', 'cards']}
          onClear={filtered ? clearFilters : undefined}
          sorts={SORTS}
          sort={sort}
          onSort={setSort}>
          <SingleSelect label="Best for" off='any' value={bestFor} options={BEST_FOR.map(({ value, label }) => ({ value, label }))} onChange={setBestFor} />
          <SingleSelect label="Card type" off='all' value={kind} options={KINDS} onChange={setKind} />
          <SingleSelect label="Issuer" off='all' value={issuer} options={issuers} onChange={setIssuer} />
          <SingleSelect label="Yearly fee" off='any' value={fee} options={FEES.map(({ value, label }) => ({ value, label }))} onChange={setFee} />
          <SingleSelect label="Lounges" off="any" value={lounges ? 'yes' : 'any'} options={[{ value: 'any', label: 'Any' }, { value: 'yes', label: 'Lounge access' }]} onChange={(v) => setLounges(v === 'yes')} />
        </FilterBar>
      </View>

      <LookGroup>
      <View style={{ gap: Spacing.two + 4 }}>
        {shown.map((r) => (
          <CardRow
            key={r.g.id}
            r={r}
            stat={stats.get(r.g.id)}
            wide={width >= 820}
            phone={width < 640}
            held={!!wallet?.cards.includes(r.g.id)}
            picked={picked.includes(r.g.id)}
            full={picked.length >= MAX_COMPARE}
            onPick={() => togglePick(r.g.id)}
          />
        ))}
        {shown.length === 0 ? <ThemedText themeColor="textSecondary">No cards match those filters.</ThemedText> : null}
      </View>
      </LookGroup>

      <View nativeID="compare-cards">
        <CitySection title="Compare cards" note={`Pick 2 to ${MAX_COMPARE} cards to see them side by side, with the best of each line highlighted. “Earning, less fee” is what ${dollars(SPEND_TOTAL)} of everyday spending earns in a year at our point values, minus the fee, before credits and offers.`}>
          <CardCompare rows={pickedRows} onRemove={togglePick} onPreset={(ids) => setPicked(ids.filter((id) => rows.some((r) => r.g.id === id)).slice(0, MAX_COMPARE))} />
        </CitySection>
      </View>

      <CompareShelf topic="cards" title="Card perks and cover, compared" hint="Lounges, free bags, hotel status, foreign fees and travel insurance" />

      <ThemedText type="small" themeColor="textSecondary">
        Offers checked December 2026 and hidden once they end or our check gets old. Fees, credits and offers change, so check the issuer&apos;s page before you apply.
        {anyPartnerCards() ? ` ${PARTNER_NOTE}` : ' We don’t earn anything from these links today, and our guides are written the same way either way.'}
      </ThemedText>
    </Screen>
  );
}

function CardRow({ r, stat, wide, phone, held, picked, full, onPick }: { r: Row; stat?: RewardsStat; wide: boolean; phone?: boolean; held: boolean; picked: boolean; full: boolean; onPick: () => void }) {
  const theme = useTheme();
  const { g, card } = r;
  const screenW = useWindowDimensions().width;
  const [artW, setArtW] = useState(0);
  const prog = rewardsById(g.program);
  const issuerMark = prog ? rewardsMark(prog) : null;
  // Inside the page's LookGroup a row opens the card's quick look; both halves of the row are the same card.
  const press = useLookPress({ kind: 'card', id: g.id, name: cardName(card), fee: g.fee, bestFor: g.bestFor, offer: r.offerText ?? undefined, pros: g.pros.slice(0, 3), cons: g.cons.slice(0, 2) });
  const opens = (el: React.ReactElement<{ onPress?: () => void }>) =>
    press ? (
      cloneElement(el, { onPress: press })
    ) : (
      <Link href={cardGuideHref(g.id)} asChild>
        {el}
      </Link>
    );
  return (
    <View style={[styles.row, { borderColor: picked ? Accent : theme.backgroundSelected }, picked && styles.rowPicked, wide && styles.rowWide]}>
      {opens(
        <Pressable style={[styles.rowMain, phone && styles.rowMainPhone]} accessibilityRole="link" accessibilityLabel={`${cardName(card)} guide`}>
          <View style={phone ? { alignSelf: 'stretch' } : undefined} onLayout={phone ? (e) => setArtW(Math.floor(e.nativeEvent.layout.width)) : undefined}>
            <CardTile card={card} width={wide ? 128 : phone ? artW || screenW - 64 : 104} held={held} />
          </View>
          <View style={{ flex: phone ? undefined : 1, minWidth: 0, gap: phone ? 4 : 2 }}>
            {phone ? (
              <View style={styles.meta}>
                <HoverHint label={CARD_KIND_LABELS[g.kind]} style={styles.stat}>
                  <LineIcon name={KIND_ICON[g.kind]} color={theme.textSecondary} size={16} />
                </HoverHint>
                {r.business ? (
                  <HoverHint label="Business card" style={styles.stat}>
                    <LineIcon name="briefcase" color={theme.textSecondary} size={16} />
                  </HoverHint>
                ) : null}
                {issuerMark ? (
                  <HoverHint label={card.issuer} style={styles.stat}>
                    <MarkLogo mark={issuerMark} size={18} />
                  </HoverHint>
                ) : null}
                <RowStats stat={stat} inline />
              </View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {CARD_KIND_LABELS[g.kind]} · {card.issuer}
              </ThemedText>
            )}
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              {cardName(card)}
            </ThemedText>
            <ThemedText type="small" numberOfLines={2}>
              {g.bestFor}
            </ThemedText>
            {phone ? null : <RowStats stat={stat} />}
          </View>
        </Pressable>
      )}
      {opens(
        <Pressable style={StyleSheet.flatten([styles.facts, wide && styles.factsWide])} accessibilityRole="link" accessibilityLabel={`${cardName(card)} guide`}>

          {phone ? <Fact phone={phone} full wideCol label="Welcome offer" value={r.offerText ?? 'Check'} accent={!!r.offerText} note={r.offerWorth ? `≈ ${dollars(r.offerWorth)}` : undefined} /> : null}
          <Fact phone={phone} small label="Yearly fee" value={r.fee ? dollars(r.fee) : 'None'} />
          {phone ? null : <Fact phone={phone} wideCol label="Welcome offer" value={r.offerText ?? 'Check'} accent={!!r.offerText} note={r.offerWorth ? `≈ ${dollars(r.offerWorth)}` : undefined} />}
          <Fact phone={phone} label={phone ? "Net earning" : "Earning, less fee"} value={r.yearValue !== null ? dollars(r.yearValue - r.fee) : '–'} note="before credits" />
          <Fact phone={phone} small label="Lounges" value={r.lounges ? 'Yes' : 'No'} />
        </Pressable>
      )}
      <View style={[styles.actions, wide && styles.actionsWide]}>
        <Button label="Apply ↗" size="sm" onPress={() => openApply(g.id, g.site)} style={wide ? styles.actionBtn : phone ? styles.actionPhone : undefined} />
        <Button
          label={picked ? 'Comparing' : 'Compare'}
          icon={picked ? '✓' : '+'}
          size="sm"
          variant={picked ? 'primary' : 'secondary'}
          disabled={full && !picked}
          onPress={onPick}
          style={[wide && styles.actionBtn, phone && styles.actionPhone, picked && { backgroundColor: theme.text, borderColor: theme.text }]}
          accessibilityLabel={picked ? `Remove ${cardName(card)} from compare` : `Add ${cardName(card)} to compare`}
        />
      </View>
    </View>
  );
}

/**
 * The community line under a card row: its vote score and how many travellers have it in their wallet, always
 * shown (0 too) like the icon rows on other cards. Counts only, never who (rewards-stats.sql).
 */
function RowStats({ stat, inline }: { stat?: RewardsStat; inline?: boolean }) {
  const theme = useTheme();
  const ups = stat?.ups ?? 0;
  const votes = ups + (stat?.downs ?? 0);
  const percent = votes ? Math.round((ups / votes) * 100) : 0;
  const holders = stat?.holders ?? 0;
  return (
    <View style={[styles.stats, inline && { marginTop: 0 }]}>
      <HoverHint label={votes ? `${percent}% voted it up (${votes} ${votes === 1 ? 'vote' : 'votes'})` : 'No votes yet · open it to vote'} style={styles.stat}>
        <LineIcon name="up" color={votes ? Accent : theme.textSecondary} fill={votes ? Accent : undefined} size={14} />
        <ThemedText type="small" themeColor={votes ? undefined : 'textSecondary'} style={styles.statNum}>
          {votes ? `${percent}%` : '0'}
          {votes ? <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>{` (${votes})`}</ThemedText> : null}
        </ThemedText>
      </HoverHint>
      <HoverHint label={`${holders.toLocaleString()} ${holders === 1 ? 'traveller has' : 'travellers have'} it in their wallet`} style={styles.stat}>
        <LineIcon name="wallet" color={theme.textSecondary} size={14} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.statNum}>
          {holders.toLocaleString()}
        </ThemedText>
      </HoverHint>
    </View>
  );
}

function Fact({ label, value, note, accent, small, wideCol, phone, full }: { phone?: boolean; full?: boolean; label: string; value: string; note?: string; accent?: boolean; small?: boolean; wideCol?: boolean }) {
  return (
    <View style={[styles.fact, small && styles.factSmall, wideCol && styles.factWide, phone && styles.factPhone, full && { flexBasis: '100%' }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={accent ? { color: Accent } : undefined} numberOfLines={2}>
        {value}
        {note && phone && full ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, fontWeight: '400' }}>{`  ${note}`}</ThemedText>
        ) : null}
      </ThemedText>
      {note && !phone ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: Spacing.three, borderRadius: 16, padding: Spacing.three },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42 },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#fff', fontSize: 13, lineHeight: 16, fontWeight: '800' },
  count: { marginLeft: 'auto', paddingBottom: 12 },
  rowPicked: { borderWidth: 2, padding: Spacing.two + 3 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: Spacing.four, alignItems: 'center' },
  barInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 999, paddingVertical: 8, paddingLeft: 18, paddingRight: 14, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  barBtn: { backgroundColor: Accent, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  row: { borderWidth: 1, borderRadius: 16, padding: Spacing.two + 4, gap: Spacing.two },
  rowWide: { flexDirection: 'row', alignItems: 'center' },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 4, flex: 1.4, minWidth: 0 },
  rowMainPhone: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two + 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.two },
  factsWide: { flex: 1.6, flexWrap: 'nowrap' },
  fact: { minWidth: 96, flex: 1, gap: 1 },
  factSmall: { minWidth: 64, flex: 0.65 },
  factPhone: { flexBasis: '28%', flexGrow: 1, flexShrink: 1, minWidth: 0 },
  actionPhone: { flex: 1, justifyContent: 'center' },
  factWide: { flex: 1.35 },
  rowCheck: { height: 24, gap: 6 },
  boxSmall: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statNum: { fontSize: 13, fontWeight: '600' },
  actionBtn: { alignSelf: 'stretch', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  actionsWide: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.two, minWidth: 124 },
});
