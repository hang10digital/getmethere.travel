import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  addPayment,
  type BudgetPeople,
  type BudgetSummary,
  COMMON_CURRENCIES,
  formatMoney,
  type ItemCost,
  type PersonShare,
  type PricedPlan,
  type SettleUp,
  removePayment,
  saveTripBudget,
  setItemCost,
  settleUp,
  summarize,
  attendeesOf,
  type TripBudget,
  type TripPayment,
  tripCurrency,
  useRates,
} from '@/lib/budget';
import { formatDay } from '@/lib/dates';
import { planById } from '@/lib/plans';
import { categoryOf, itemTime } from '@/lib/item-types';
import { shortName } from '@/lib/profile';
import type { Category, ItineraryItem, Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { HoverHint } from './hover-hint';
import { ItemIcon } from './item-icon';
import { ThemedText } from './themed-text';
import { Chip, Segmented } from './ui';

const LABELS: Record<Category, string> = {
  travel: 'Travel',
  stay: 'Stays',
  activity: 'Activities',
  other: 'Other',
};
const RED = '#D93F3F';
const GREEN = '#1E9E5A';

/**
 * What the trip costs, for groups as well as solo trips: the total, each person's share (counting only
 * the plans they're on), who paid what and who owes whom, and every plan with a price box, so filling in
 * a budget is a quick pass down one list. Only the trip's planners see this.
 */
export function BudgetView({
  trip,
  items,
  costs,
  budget,
  payments,
  people,
  group,
  userId,
  missingTables,
  missingSettleUp,
  groupTools,
  onOpen,
  onError,
}: {
  trip: Trip;
  items: ItineraryItem[];
  costs: ItemCost[];
  budget: TripBudget | null;
  payments: TripPayment[];
  /** Who the costs are split between. */
  people: BudgetPeople;
  /** Everyone on the trip, for names and photos. */
  group: User[];
  userId: string | null;
  missingTables?: boolean;
  missingSettleUp?: boolean;
  /**
   * The group tools (Per person, who paid, settle up, guests with someone): paid, unlocked when anyone
   * planning the trip is on a paid plan. Null while that's being checked.
   */
  groupTools: boolean | null;
  onOpen: (item: ItineraryItem) => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const currency = tripCurrency(budget, costs);
  const target = budget?.target ?? null;
  const needsRates = costs.some((c) => c.currency !== currency) || payments.some((p) => p.currency !== currency);
  const rates = useRates(currency, needsRates);
  const memberIds = [trip.ownerId, ...trip.memberIds];
  const sum = summarize(items, costs, currency, people, memberIds, rates);
  const [targetDraft, setTargetDraft] = useState<string | null>(null);
  const isGroup = people.travellers > 1;
  const together = people.named.length > 1;
  const canSettle = together && groupTools === true;
  const userOf = (id: string) => group.find((u) => u.id === id);
  const nameOf = (id: string) => {
    const u = userOf(id);
    return u ? (id === userId ? 'You' : shortName(u)) : 'Someone';
  };
  const run = (p: Promise<unknown>) =>
    p.then(
      () => onError(null),
      (e: Error) => onError(e.message),
    );
  const save = (patch: Partial<TripBudget>) =>
    run(
      saveTripBudget({
        tripId: trip.id,
        currency,
        travellers: people.travellers,
        target,
        guestHosts: budget?.guestHosts ?? null,
        ...patch,
      }),
    );
  /** Guests are saved with who each one is with; the traveller count follows. */
  const setGuests = (guestHosts: string[]) => save({ guestHosts, travellers: people.named.length + guestHosts.length });

  const pricedById = new Map([...sum.plans, ...sum.ideas].map((p) => [p.item.id, p]));
  const ordered = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const planned = ordered.filter((i) => i.day);
  const ideas = ordered.filter((i) => !i.day);
  const maxCat = Math.max(1, ...sum.byCategory.map((c) => c.total ?? 0));
  const totalText = sum.total !== null ? formatMoney(sum.total, currency) : sum.byCurrency.map((c) => formatMoney(c.amount, c.currency)).join(' + ');
  const spentShare = target && sum.total !== null ? Math.min(1, sum.total / target) : null;
  const mine = sum.shares.find((s) => s.userId && s.userId === userId);
  const even = sum.total !== null && sum.plans.length ? sum.total / people.travellers : null;

  const unpriced = planned.filter((i) => !costs.some((c) => c.itemId === i.id));
  const [onlyUnpriced, setOnlyUnpriced] = useState(false);
  const [hideFree, setHideFree] = useState(false);
  const [sort, setSort] = useState<'date' | 'price'>('date');
  const memberSet = new Set(memberIds);
  const [ideasOpen, setIdeasOpen] = useState(false);
  // Rows lay their controls out in one line when there's room, and stack them under the price on phones.
  const [listWidth, setListWidth] = useState(0);
  const narrow = listWidth > 0 && listWidth < 560;
  const settle = canSettle && !missingSettleUp ? settleUp(sum, payments, rates) : null;
  const anyPaid = sum.plans.some((p) => p.cost.paidBy);

  const row = (item: ItineraryItem) => (
    <PriceRow
      key={item.id}
      item={item}
      cost={costs.find((c) => c.itemId === item.id)}
      priced={pricedById.get(item.id)}
      currency={currency}
      people={people}
      showPayer={canSettle && !missingSettleUp && !!item.day}
      payerColumn={payerColumn}
      going={isGroup ? attendeesOf(item, people, memberSet) : null}
      narrow={narrow}
      nameOf={nameOf}
      userOf={userOf}
      onOpen={() => onOpen(item)}
      onError={onError}
    />
  );
  const payerColumn = canSettle && !missingSettleUp;
  const costOf = (i: ItineraryItem) => costs.find((c) => c.itemId === i.id);
  const free = planned.filter((i) => costOf(i)?.amount === 0);
  // The list as asked for: only unpriced plans or everything, free ones hidden, by date or biggest price first.
  const filtered = (onlyUnpriced && unpriced.length ? unpriced : planned).filter((i) => !(hideFree && costOf(i)?.amount === 0));
  const groupPrice = (i: ItineraryItem) => {
    const p = pricedById.get(i.id);
    return p ? (p.total ?? p.groupAmount) : -1;
  };
  const shown = sort === 'price' ? [...filtered].sort((a, b) => groupPrice(b) - groupPrice(a)) : filtered;

  // Where you stand with the group, in one line under the total: "You owe Jess M. $120".
  const myMoves = settle && anyPaid && userId ? settle.transfers.filter((t) => t.from === userId || t.to === userId) : [];
  const standing =
    !settle || !anyPaid
      ? null
      : myMoves.length
        ? myMoves
            .slice(0, 2)
            .map((t) =>
              t.from === userId
                ? `You owe ${nameOf(t.to)} ${formatMoney(t.amount, currency)}`
                : `${nameOf(t.from)} owes you ${formatMoney(t.amount, currency)}`,
            )
            .join(' · ') + (myMoves.length > 2 ? ` · ${myMoves.length - 2} more below` : '')
        : settle.transfers.length
          ? 'You’re square. Others still owe each other: see Settle up below.'
          : 'Everyone’s square.';

  return (
    <View style={{ gap: Spacing.four }}>
      {missingTables ? (
        <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">Prices need a quick database update before they can be saved: run budget.sql in the Supabase SQL Editor.</ThemedText>
        </View>
      ) : null}

      {/* The total, big and simple, with your part and where you stand. */}
      <View style={[styles.hero, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          Trip cost
        </ThemedText>
        {sum.plans.length ? (
          <ThemedText style={styles.total}>{totalText}</ThemedText>
        ) : (
          <>
            <ThemedText style={[styles.total, { color: theme.textSecondary }]}>{formatMoney(0, currency)}</ThemedText>
            <ThemedText themeColor="textSecondary">
              {planned.length
                ? 'No prices yet. Type what each plan costs in the list below, or add a price when you open a plan.'
                : 'Add plans to the itinerary, then put a price on each to see what the trip costs.'}
            </ThemedText>
          </>
        )}
        {sum.plans.length && isGroup && sum.total !== null ? (
          sum.uneven ? (
            <ThemedText themeColor="textSecondary">
              {mine && mine.amount !== null ? (
                <>
                  Your share{' '}
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {formatMoney(mine.amount, currency)}
                  </ThemedText>
                  {' · '}
                </>
              ) : null}
              {people.travellers} travellers · shares differ by who&apos;s on each plan
            </ThemedText>
          ) : (
            <ThemedText themeColor="textSecondary">
              {formatMoney(even ?? 0, currency)} per person · {people.travellers} travellers
            </ThemedText>
          )
        ) : null}
        {standing ? (
          <ThemedText
            type="smallBold"
            style={{
              color: myMoves.some((t) => t.from === userId) ? RED : myMoves.length ? GREEN : theme.text,
            }}>
            {standing}
          </ThemedText>
        ) : null}
        {target ? (
          <View style={{ gap: Spacing.one, marginTop: Spacing.two }}>
            <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${(spentShare ?? 0) * 100}%`,
                    backgroundColor: sum.total !== null && sum.total > target ? RED : Accent,
                  },
                ]}
              />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {sum.total === null
                ? `Budget ${formatMoney(target, currency)}`
                : sum.total > target
                  ? `${formatMoney(sum.total - target, currency)} over your ${formatMoney(target, currency)} budget`
                  : `${formatMoney(target - sum.total, currency)} left of ${formatMoney(target, currency)}`}
            </ThemedText>
          </View>
        ) : null}
        {sum.plans.length || (sum.ideas.length && sum.ideasTotal !== null) ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.one }}>
            {sum.plans.length ? `${sum.plans.length} of ${planned.length} ${planned.length === 1 ? 'plan' : 'plans'} priced` : ''}
            {sum.ideas.length && sum.ideasTotal !== null
              ? `${sum.plans.length ? ' · ' : ''}${formatMoney(sum.ideasTotal, currency)} more in priced ideas, not counted until they're on the itinerary`
              : ''}
            {sum.converted && rates ? ` · other currencies at today's rates (${rates.date})` : ''}
            {sum.converted && !rates && sum.total === null ? ' · totals stay in each currency until rates load' : ''}
          </ThemedText>
        ) : null}
      </View>

      {/* Where the money goes. */}
      {sum.plans.length ? (
        <View style={{ gap: Spacing.two }}>
          {sum.byCategory
            .filter((c) => c.count)
            .map((c) => (
              <View key={c.category} style={styles.catRow}>
                <ThemedText type="small" style={[styles.catLabel, narrow && { width: 96 }]}>
                  {categoryOf(c.category).icon} {LABELS[c.category]}
                </ThemedText>
                <View style={[styles.bar, styles.catBar, { backgroundColor: theme.backgroundElement }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${((c.total ?? 0) / maxCat) * 100}%`,
                        backgroundColor: Accent,
                      },
                    ]}
                  />
                </View>
                <ThemedText type="smallBold" style={styles.catAmount}>
                  {c.total !== null ? formatMoney(c.total, currency) : '—'}
                </ThemedText>
              </View>
            ))}
        </View>
      ) : null}

      {/* Every plan with its price: the list you fill in, so it comes before anything worked out from it. */}
      <View onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}>
        <Section
          title="Prices"
          hint={
            planned.length
              ? [
                  'Type a price next to each plan, or 0 if it’s free.',
                  isGroup ? 'Total is the whole plan, Each is per person.' : '',
                  canSettle && !missingSettleUp ? 'Tap the circle to pick who paid.' : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              : undefined
          }
          right={null}>
          {sum.plans.length ? (
            <View style={styles.toolbar}>
              <Segmented
                small
                value={sort}
                onChange={setSort}
                accessibilityLabel="Sort plans"
                options={[
                  { value: 'date', label: 'By date' },
                  { value: 'price', label: 'By price', accessibilityLabel: 'Biggest price first' },
                ]}
              />
              {unpriced.length ? <Chip label={`No price (${unpriced.length})`} selected={onlyUnpriced} onPress={() => setOnlyUnpriced(!onlyUnpriced)} /> : null}
              {free.length ? <Chip label={`Hide free (${free.length})`} selected={hideFree} onPress={() => setHideFree(!hideFree)} /> : null}
            </View>
          ) : null}
          {planned.length && !narrow ? (
            <View style={[styles.colHeads, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, { flex: 1, paddingLeft: 38 }]}>
                Plan
              </ThemedText>
              {isGroup ? (
                <>
                  <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, { width: GOING_W }]}>
                    Going
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, { width: TOGGLE_W, textAlign: 'center' }]}>
                    Price is
                  </ThemedText>
                </>
              ) : null}
              {payerColumn ? (
                <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, { width: PAYER_W, textAlign: 'center' }]}>
                  Paid
                </ThemedText>
              ) : null}
              <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, { width: PRICE_W, textAlign: 'right', paddingRight: Spacing.two }]}>
                {sort === 'price' ? 'Price ↓' : 'Price'}
              </ThemedText>
            </View>
          ) : null}
          {shown.map(row)}
          {planned.length && !shown.length ? (
            <ThemedText themeColor="textSecondary" style={{ paddingVertical: Spacing.two }}>
              Nothing to show with these filters.
            </ThemedText>
          ) : null}
          {planned.length === 0 ? (
            <ThemedText themeColor="textSecondary" style={{ paddingVertical: Spacing.two }}>
              Nothing on the itinerary yet. Plans you add there show up here, ready for a price.
            </ThemedText>
          ) : null}
        </Section>
      </View>

      {ideas.length ? (
        <View>
          <Pressable onPress={() => setIdeasOpen(!ideasOpen)} accessibilityRole="button" accessibilityState={{ expanded: ideasOpen }}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              Ideas ({ideas.length}) {ideasOpen ? '▴' : '▾'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: Spacing.one }}>
              Not on the itinerary yet, so not in the total or anyone&apos;s share.
              {sum.ideas.length && sum.ideasTotal !== null ? ` ${formatMoney(sum.ideasTotal, currency)} priced so far.` : ''}
            </ThemedText>
          </Pressable>
          {ideasOpen ? ideas.map(row) : null}
        </View>
      ) : null}

      {/* Each person's share. */}
      {together && sum.plans.length && groupTools === false ? <GroupUpsell /> : null}
      {isGroup && sum.plans.length && (groupTools === true || (!together && groupTools !== null)) ? (
        <Section
          title="Per person"
          hint={
            sum.uneven
              ? 'Each share counts only the plans that person is on. Tap a name to see them.'
              : 'Everyone is on every priced plan, so shares are equal.'
          }>
          {sum.shares.map((s) => (
            <ShareRow
              key={s.key}
              share={s}
              currency={currency}
              user={s.userId ? userOf(s.userId) : undefined}
              name={s.userId ? nameOf(s.userId) : s.guestOf ? guestLabel(nameOf(s.guestOf), s.guestCount ?? 1) : ''}
            />
          ))}
        </Section>
      ) : null}

      {/* Who paid, and who owes whom: worked out from the payers picked above. */}
      {canSettle && sum.plans.length ? (
        missingSettleUp || !settle ? (
          <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small">To track who paid and who owes whom, run settle-up.sql in the Supabase SQL Editor.</ThemedText>
          </View>
        ) : (
          <SettleUpSection trip={trip} sum={sum} settle={settle} payments={payments} nameOf={nameOf} userOf={userOf} onError={onError} />
        )
      ) : null}

      {/* Settings. */}
      <View style={[styles.settings, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.setting}>
          <ThemedText type="smallBold">Show totals in</ThemedText>
          <View style={styles.chips}>
            {[...new Set([currency, ...COMMON_CURRENCIES])].map((c) => (
              <Chip key={c} label={c} selected={c === currency} onPress={() => save({ currency: c })} />
            ))}
          </View>
        </View>
        <View style={styles.setting}>
          <ThemedText type="smallBold">{people.named.length > 1 ? 'Guests not on Getmethere' : 'Travellers'}</ThemedText>
          <View style={styles.stepper}>
            {together && groupTools === false ? (
              <ThemedText type="small" themeColor="textSecondary">
                {people.guests ? `${people.guests} ${people.guests === 1 ? 'guest' : 'guests'} on this trip. ` : ''}
                Adding a partner, kids or friends who aren’t on Getmethere, each covered by their person, comes with group budgeting on a{' '}
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }} onPress={() => router.push('/pricing')}>
                  paid plan
                </ThemedText>
                .
              </ThemedText>
            ) : together ? (
              <GuestList people={people} userId={userId} nameOf={nameOf} onChange={setGuests} />
            ) : (
              <>
                <Step label="−" more={false} onPress={() => people.guests > 0 && setGuests(people.guestHosts.slice(0, -1))} />
                <ThemedText type="smallBold" style={{ minWidth: 24, textAlign: 'center' }}>
                  {people.travellers}
                </ThemedText>
                <Step label="+" more onPress={() => people.travellers < 50 && setGuests([...people.guestHosts, trip.ownerId])} />
                <ThemedText type="small" themeColor="textSecondary">
                  Per-person prices count once for each. Invite people to the trip to split plans between them.
                </ThemedText>
              </>
            )}
          </View>
        </View>
        <View style={styles.setting}>
          <ThemedText type="smallBold">Budget (optional)</ThemedText>
          <TextInput
            value={targetDraft ?? (target ? String(target) : '')}
            onChangeText={setTargetDraft}
            onBlur={() => {
              if (targetDraft === null) return;
              const n = Number(targetDraft.replace(/[^0-9.]/g, ''));
              setTargetDraft(null);
              void save({ target: targetDraft.trim() && n > 0 ? n : null });
            }}
            placeholder={`e.g. 5000 ${currency}`}
            placeholderTextColor={theme.textSecondary}
            keyboardType="decimal-pad"
            style={[
              styles.input,
              {
                color: theme.text,
                borderColor: theme.backgroundSelected,
                width: 180,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

/** On a group trip without a paid planner: what the group tools do, and where to get them. */
function GroupUpsell() {
  const theme = useTheme();
  return (
    <View style={[styles.upsell, { backgroundColor: AccentTint, borderColor: Accent }]}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        Split costs with your group
      </ThemedText>
      <View style={{ gap: 2 }}>
        {[
          'Each person’s share, counting only the plans they’re on',
          'Who paid what, and the fewest payments to settle up',
          'Guests not on Getmethere, covered by their person',
        ].map((t) => (
          <ThemedText key={t} type="small" style={{ color: theme.text }}>
            ✓ {t}
          </ThemedText>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Unlocks when anyone planning this trip is on a paid plan, from ${planById('traveller').pricePerYear} a year. One paid planner covers the whole group.
      </ThemedText>
      <Pressable onPress={() => router.push('/pricing')} style={[styles.upsellButton, { backgroundColor: Accent }]} accessibilityRole="button">
        <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
          See plans
        </ThemedText>
      </Pressable>
    </View>
  );
}

function Section({ title, hint, right, children }: { title: string; hint?: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" style={{ fontSize: 16, flex: 1 }}>
          {title}
        </ThemedText>
        {right}
      </View>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: Spacing.one }}>
          {hint}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

/** One person's share, opening to the plans it's made of. */
function ShareRow({ share, currency, user, name }: { share: PersonShare; currency: string; user?: User; name: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.shareRow, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => setOpen(!open)} style={styles.shareHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        {user ? (
          <Avatar user={user} size={28} />
        ) : (
          <View
            style={[
              styles.icon,
              {
                backgroundColor: theme.backgroundSelected,
                width: 28,
                height: 28,
              },
            ]}>
            <ThemedText type="small">👤</ThemedText>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <ThemedText type="small" style={{ fontWeight: '600' }}>
            {name}
            {share.maybe ? (
              <ThemedText type="small" themeColor="textSecondary">
                {'  '}Maybe
              </ThemedText>
            ) : null}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {share.plans.length} {share.plans.length === 1 ? 'plan' : 'plans'} {open ? '▴' : '▾'}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={styles.money}>
          {share.amount !== null ? formatMoney(share.amount, currency) : '—'}
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={styles.sharePlans}>
          {share.plans.map((p) => (
            <View key={p.item.id} style={styles.sharePlan}>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
                {p.item.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.money}>
                {p.amount !== null ? formatMoney(p.amount, currency) : '—'}
              </ThemedText>
            </View>
          ))}
          {share.plans.length === 0 ? (
            <ThemedText type="small" themeColor="textSecondary">
              Not on any priced plan yet.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Balances and the fewest payments to square everyone up, with a record of payments made. */
function SettleUpSection({
  trip,
  sum,
  settle: s,
  payments,
  nameOf,
  userOf,
  onError,
}: {
  trip: Trip;
  sum: BudgetSummary;
  settle: SettleUp;
  payments: TripPayment[];
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const { currency } = sum;
  const anyPaid = sum.plans.some((p) => p.cost.paidBy);
  const [busy, setBusy] = useState<string | null>(null);
  const record = (from: string, to: string, amount: number) => {
    const key = `${from}>${to}`;
    setBusy(key);
    addPayment({ tripId: trip.id, from, to, amount, currency })
      .then(
        () => onError(null),
        (e: Error) => onError(e.message),
      )
      .finally(() => setBusy(null));
  };
  const hint = !anyPaid
    ? 'Nobody’s marked as paying for anything yet. Tap the circle next to a price above to pick who paid, and this works out who owes whom.'
    : s.unpaid
      ? `${s.unpaid} priced ${s.unpaid === 1 ? 'plan has' : 'plans have'} no payer yet and ${s.unpaid === 1 ? "isn't" : "aren't"} counted here.`
      : 'Every priced plan has a payer. Tap Mark paid once the money has changed hands.';
  return (
    <Section title="Settle up" hint={hint}>
      {anyPaid ? (
        <View style={{ gap: Spacing.three }}>
          {/* Who pays whom. */}
          <View style={[styles.transfers, { backgroundColor: theme.backgroundElement }]}>
            {s.transfers.length ? (
              s.transfers.map((t) => (
                <View key={`${t.from}>${t.to}`} style={styles.transfer}>
                  <ThemedText style={{ flex: 1 }}>
                    <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                      {nameOf(t.from)}
                    </ThemedText>
                    {nameOf(t.from) === 'You' ? ' pay ' : ' pays '}
                    <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                      {nameOf(t.to) === 'You' ? 'you' : nameOf(t.to)}
                    </ThemedText>
                  </ThemedText>
                  <ThemedText type="smallBold" style={[styles.money, { fontSize: 16 }]}>
                    {formatMoney(t.amount, currency)}
                  </ThemedText>
                  <Pressable
                    onPress={() => busy === null && record(t.from, t.to, t.amount)}
                    style={[
                      styles.smallButton,
                      {
                        borderColor: Accent,
                        opacity: busy === `${t.from}>${t.to}` ? 0.5 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Mark ${nameOf(t.from)} paying ${nameOf(t.to)} as done`}>
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                      Mark paid
                    </ThemedText>
                  </Pressable>
                </View>
              ))
            ) : (
              <ThemedText type="smallBold">✓ Everyone&apos;s square.</ThemedText>
            )}
          </View>

          {/* Each person's balance. */}
          <View>
            {s.balances.map((b) => (
              <View key={b.userId} style={[styles.balance, { borderColor: theme.backgroundSelected }]}>
                {userOf(b.userId) ? <Avatar user={userOf(b.userId)!} size={24} /> : null}
                <View style={{ flex: 1 }}>
                  <ThemedText type="small" style={{ fontWeight: '600' }}>
                    {nameOf(b.userId)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                    Paid {formatMoney(b.paid, currency)} · share {formatMoney(b.owes, currency)}
                    {b.guestPart >= 0.01 ? ` (${formatMoney(b.guestPart, currency)} for guests)` : ''}
                    {Math.abs(b.settled) >= 0.01 ? ` · ${b.settled > 0 ? 'sent' : 'received'} ${formatMoney(Math.abs(b.settled), currency)}` : ''}
                  </ThemedText>
                </View>
                <ThemedText
                  type="smallBold"
                  style={[
                    styles.money,
                    {
                      color: b.net > 0.005 ? GREEN : b.net < -0.005 ? RED : theme.textSecondary,
                    },
                  ]}>
                  {b.net > 0.005 ? `gets ${formatMoney(b.net, currency)}` : b.net < -0.005 ? `owes ${formatMoney(-b.net, currency)}` : 'square'}
                </ThemedText>
              </View>
            ))}
          </View>

          {s.incomplete ? (
            <ThemedText type="small" themeColor="textSecondary">
              Some amounts are in other currencies and are left out until exchange rates load.
            </ThemedText>
          ) : null}

          {/* Payments made so far. */}
          {payments.length ? (
            <View>
              <ThemedText type="smallBold">Payments made</ThemedText>
              {payments.map((p) => (
                <View key={p.id} style={styles.payment}>
                  <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                    {nameOf(p.from)} paid {nameOf(p.to) === 'You' ? 'you' : nameOf(p.to)} {formatMoney(p.amount, p.currency)} ·{' '}
                    {new Date(p.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </ThemedText>
                  <Pressable
                    onPress={() =>
                      removePayment(trip.id, p.id).then(
                        () => onError(null),
                        (e: Error) => onError(e.message),
                      )
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Remove this payment"
                    hitSlop={8}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
                      Undo
                    </ThemedText>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Section>
  );
}

/** "Your guest", "Sam C.'s guests (each of 2)" */
function guestLabel(host: string, count: number): string {
  const whose = host === 'You' ? 'Your' : `${host}’s`;
  return count === 1 ? `${whose} guest` : `${whose} guests (each of ${count})`;
}

/**
 * Guests not on Getmethere, each with the person they're with: that person's share covers theirs when
 * settling up. A new guest starts with whoever adds them; tap a name to move a guest to someone else.
 */
function GuestList({
  people,
  userId,
  nameOf,
  onChange,
}: {
  people: BudgetPeople;
  userId: string | null;
  nameOf: (id: string) => string;
  onChange: (guestHosts: string[]) => void;
}) {
  const theme = useTheme();
  const adder = userId && people.named.includes(userId) ? userId : people.named[0];
  return (
    <View style={{ gap: Spacing.two, flex: 1 }}>
      <ThemedText type="small" themeColor="textSecondary">
        A partner, kids or friends who aren’t on the trip page. They share plans for everyone, and the person they’re with covers their share when settling up.{' '}
        {people.named.length} on the trip
        {people.maybes.size ? ` (${people.maybes.size} maybe)` : ''}
        {people.guests ? ` + ${people.guests} ${people.guests === 1 ? 'guest' : 'guests'}` : ''} = {people.travellers} travellers.
      </ThemedText>
      {people.guestHosts.map((host, i) => (
        <View key={i} style={[styles.guestRow, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="small" style={{ fontWeight: '600', minWidth: 64 }}>
            Guest {i + 1}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            with
          </ThemedText>
          <View style={[styles.chips, { flex: 1 }]}>
            {people.named.map((id) => (
              <Chip
                key={id}
                label={nameOf(id)}
                selected={id === host}
                onPress={() => id !== host && onChange(people.guestHosts.map((h, j) => (j === i ? id : h)))}
              />
            ))}
          </View>
          <Pressable
            onPress={() => onChange(people.guestHosts.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={`Remove guest ${i + 1}`}
            hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
              Remove
            </ThemedText>
          </Pressable>
        </View>
      ))}
      {people.travellers < 50 ? (
        <Pressable
          onPress={() => onChange([...people.guestHosts, adder])}
          style={[styles.smallButton, { borderColor: Accent, alignSelf: 'flex-start' }]}
          accessibilityRole="button">
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            + Add a guest
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** "Everyone", "Jess M. and Tom R.", "Jess M., Tom R. and 2 more" */
function whoLabel(p: PricedPlan | undefined, item: ItineraryItem, people: BudgetPeople, nameOf: (id: string) => string): string {
  if (!item.details.who?.length || (p && !p.split)) return people.travellers > 1 ? 'Everyone' : '';
  const names = (p?.userIds ?? item.details.who).map(nameOf);
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

/**
 * One plan with its price on one compact row: the plan (tap to open it), then, next to the price, whether
 * the price is the Total or Each person's and a circle for who paid. The amount saves on Enter or when you
 * leave the box; clearing it takes the price off. On phones the two small controls sit under the price.
 */
function PriceRow({
  item,
  cost,
  priced,
  currency,
  people,
  showPayer,
  payerColumn,
  going,
  narrow,
  nameOf,
  userOf,
  onOpen,
  onError,
}: {
  item: ItineraryItem;
  cost?: ItemCost;
  priced?: PricedPlan;
  currency: string;
  people: BudgetPeople;
  showPayer: boolean;
  /** The list has a Paid column, so rows without a payer keep its space. */
  payerColumn: boolean;
  /** Who's on the plan (group trips), shown as faces in the Going column. */
  going: { userIds: string[]; guests: number } | null;
  narrow: boolean;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onOpen: () => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const cur = cost?.currency ?? currency;
  const run = (p: Promise<unknown>) =>
    p.then(
      () => onError(null),
      (e: Error) => onError(e.message),
    );
  const commit = () => {
    if (draft === null) return;
    const text = draft.replace(/[^0-9.]/g, '');
    setDraft(null);
    const amount = text ? Number(text) : null;
    if (amount === (cost?.amount ?? null)) return;
    void run(
      setItemCost(item.tripId, item.id, amount === null || !Number.isFinite(amount) ? null : { amount, currency: cur, perPerson: cost?.perPerson ?? false }),
    );
  };
  const who = whoLabel(priced, item, people, nameOf);
  const heads = priced?.heads ?? 1;
  const maths =
    cost && cost.amount === 0
      ? 'Free'
      : cost && priced && heads > 1
        ? cost.perPerson
          ? `${formatMoney(cost.amount, cost.currency)} × ${heads} = ${formatMoney(priced.groupAmount, cost.currency)}`
          : `${formatMoney(priced.groupAmount / heads, cost.currency)} each`
        : '';
  // Whoever could have paid: the people on the plan first, then everyone else on the trip.
  const payers = [...new Set([...(priced?.userIds ?? []), ...people.named])];

  const toggle =
    cost && people.travellers > 1 ? (
      <Segmented
        small
        value={cost.perPerson ? 'each' : 'total'}
        onChange={(v) =>
          (v === 'each') !== cost.perPerson &&
          run(
            setItemCost(item.tripId, item.id, {
              ...cost,
              perPerson: v === 'each',
            }),
          )
        }
        accessibilityLabel={`Is the price of ${item.title} the total or per person?`}
        options={[
          {
            value: 'total',
            label: 'Total',
            accessibilityLabel: 'Price is for everyone on the plan',
          },
          {
            value: 'each',
            label: 'Each',
            accessibilityLabel: 'Price is per person',
          },
        ]}
      />
    ) : null;
  const payer =
    cost && showPayer ? (
      <PayerButton
        paidBy={cost.paidBy ?? null}
        payers={payers}
        title={item.title}
        nameOf={nameOf}
        userOf={userOf}
        onPick={(id) => void run(setItemCost(item.tripId, item.id, { ...cost, paidBy: id }))}
      />
    ) : null;
  const priceBox = (
    <View
      style={[
        styles.priceBox,
        {
          borderColor: theme.backgroundSelected,
          backgroundColor: theme.background,
        },
      ]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {cur}
      </ThemedText>
      <TextInput
        value={draft ?? (cost ? cost.amount.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '')}
        onChangeText={setDraft}
        onBlur={commit}
        onSubmitEditing={commit}
        placeholder="Add"
        placeholderTextColor={theme.textSecondary}
        keyboardType="decimal-pad"
        accessibilityLabel={`Price of ${item.title}`}
        style={[styles.priceInput, { color: theme.text }]}
      />
    </View>
  );

  return (
    <View style={[styles.priceRow, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={onOpen} style={styles.priceItem} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`}>
        <View style={[styles.icon, { backgroundColor: AccentTint }]}>
          <ItemIcon item={item} size={14} />
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
            {item.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }} numberOfLines={narrow ? 2 : 1}>
            {[item.day ? formatDay(item.day) : 'Idea', going && !narrow ? '' : who, maths].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      </Pressable>
      {narrow ? (
        <View style={styles.stack}>
          {priceBox}
          {toggle || payer ? (
            <View style={styles.controls}>
              {toggle}
              {payer}
            </View>
          ) : null}
        </View>
      ) : (
        // Fixed-width columns, so every row lines up under the headers.
        <View style={styles.controls}>
          {going ? (
            <>
              <View style={{ width: GOING_W }}>
                <Faces userIds={going.userIds} guests={going.guests} label={who} userOf={userOf} />
              </View>
              <View style={{ width: TOGGLE_W, alignItems: 'center' }}>{toggle}</View>
            </>
          ) : null}
          {payerColumn ? <View style={{ width: PAYER_W, alignItems: 'center' }}>{payer}</View> : null}
          {priceBox}
        </View>
      )}
    </View>
  );
}

const PAYER_SIZE = 28;
// Column widths on wide screens, shared by the headers and the rows.
const GOING_W = 104;
const TOGGLE_W = 100;
const PAYER_W = 36;
const PRICE_W = 116;

/** Who's on a plan as a row of small overlapping faces, "+N" past four (guests count too). */
function Faces({ userIds, guests, label, userOf }: { userIds: string[]; guests: number; label: string; userOf: (id: string) => User | undefined }) {
  const theme = useTheme();
  const users = userIds.map(userOf).filter((u): u is User => !!u);
  const shownUsers = users.slice(0, 4);
  const extra = users.length - shownUsers.length + guests;
  const names =
    label === 'Everyone' ? `Everyone: ${users.map((u) => shortName(u)).join(', ')}${guests ? ` + ${guests} ${guests === 1 ? 'guest' : 'guests'}` : ''}` : label;
  return (
    <HoverHint label={names} style={styles.faces}>
      {shownUsers.map((u, i) => (
        <View key={u.id} style={[styles.face, { borderColor: theme.background, marginLeft: i ? -6 : 0 }]}>
          <Avatar user={u} size={22} />
        </View>
      ))}
      {extra > 0 ? (
        <View
          style={[
            styles.face,
            styles.more,
            { borderColor: theme.background, backgroundColor: theme.backgroundSelected, marginLeft: shownUsers.length ? -6 : 0 },
          ]}>
          <ThemedText type="small" style={{ fontSize: 10, fontWeight: '700' }}>
            +{extra}
          </ThemedText>
        </View>
      ) : null}
    </HoverHint>
  );
}

/**
 * Who paid, as a small round photo next to the price (a dashed "?" circle when nobody has yet). Tapping it
 * opens a short menu of the people on the trip: under the circle on wide screens, as a sheet on phones.
 */
function PayerButton({
  paidBy,
  payers,
  title,
  nameOf,
  userOf,
  onPick,
}: {
  paidBy: string | null;
  payers: string[];
  title: string;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onPick: (id: string | null) => void;
}) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const phone = width < 600;
  const anchor = useRef<React.ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{
    top: number;
    right: number;
    up: boolean;
  } | null>(null);
  const user = paidBy ? userOf(paidBy) : undefined;
  const label = paidBy ? `Paid by ${nameOf(paidBy)}` : 'Who paid?';
  const MENU = 52 + (payers.length + 1) * 44;
  const show = () =>
    anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      const up = y + h + MENU > height - 16 && y > MENU;
      setAt({
        top: up ? y - MENU - 6 : y + h + 6,
        right: Math.max(Spacing.three, width - (x + w)),
        up,
      });
    });
  const pick = (id: string | null) => {
    setAt(null);
    if (id !== paidBy) onPick(id);
  };
  const option = (id: string | null) => {
    const u = id ? userOf(id) : undefined;
    const on = id === paidBy;
    return (
      <Pressable
        key={id ?? 'nobody'}
        accessibilityRole="menuitem"
        accessibilityState={{ selected: on }}
        onPress={() => pick(id)}
        style={({ pressed }) => [styles.menuItem, (pressed || on) && { backgroundColor: theme.backgroundElement }]}>
        {u ? (
          <Avatar user={u} size={26} />
        ) : (
          <View style={[styles.noPayer, { borderColor: theme.textSecondary, width: 26, height: 26 }]}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              –
            </ThemedText>
          </View>
        )}
        <ThemedText type="small" style={{ flex: 1, fontWeight: on ? '700' : '400' }}>
          {id ? nameOf(id) : 'Nobody yet'}
        </ThemedText>
        {on ? <ThemedText style={{ color: Accent, fontWeight: '800' }}>✓</ThemedText> : null}
      </Pressable>
    );
  };
  return (
    <View ref={anchor} collapsable={false}>
      <HoverHint label={label} align="right">
        <Pressable
          onPress={show}
          accessibilityRole="button"
          accessibilityLabel={`${label} Change who paid for ${title}`}
          accessibilityState={{ expanded: !!at }}
          hitSlop={6}>
          {user ? (
            <Avatar user={user} size={PAYER_SIZE} />
          ) : (
            <View style={[styles.noPayer, { borderColor: theme.textSecondary }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, fontWeight: '700' }}>
                ?
              </ThemedText>
            </View>
          )}
        </Pressable>
      </HoverHint>
      <Modal visible={!!at} transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={() => setAt(null)}>
        <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={() => setAt(null)} accessibilityLabel="Close">
          <Pressable
            onPress={() => {}}
            accessibilityRole="menu"
            style={[
              styles.menu,
              {
                backgroundColor: theme.background,
                borderColor: theme.backgroundSelected,
              },
              phone
                ? styles.sheet
                : {
                    position: 'absolute',
                    top: at?.top ?? 0,
                    right: at?.right ?? 0,
                    width: 240,
                  },
            ]}>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.menuHead}>
              Who paid for {title}?
            </ThemedText>
            {payers.map(option)}
            {option(null)}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Step({ label, more, onPress }: { label: string; more: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.step} accessibilityRole="button" accessibilityLabel={more ? 'More' : 'Fewer'}>
      <ThemedText type="smallBold" style={{ color: Accent, fontSize: 18 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  upsell: {
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  upsellButton: {
    alignSelf: 'flex-start',
    borderRadius: Radius.button,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  notice: { borderRadius: 12, padding: Spacing.three },
  hero: { borderRadius: 18, padding: Spacing.four, gap: 2 },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  total: {
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  catLabel: { width: 120 },
  catBar: { flex: 1, height: 8 },
  catAmount: { width: 96, textAlign: 'right', fontVariant: ['tabular-nums'] },
  money: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  shareRow: { borderBottomWidth: 1, paddingVertical: Spacing.two },
  shareHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sharePlans: { paddingLeft: 36, paddingTop: Spacing.one, gap: 2 },
  sharePlan: { flexDirection: 'row', gap: Spacing.two },
  transfers: { borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  transfer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  smallButton: {
    borderWidth: 1.5,
    borderRadius: Radius.button,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
    paddingVertical: Spacing.one,
    borderBottomWidth: 1,
  },
  payment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
  },
  priceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stack: { alignItems: 'flex-end', gap: Spacing.one },
  noPayer: {
    width: PAYER_SIZE,
    height: PAYER_SIZE,
    borderRadius: PAYER_SIZE / 2,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'transparent' },
  backdropPhone: {
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  menu: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingVertical: Spacing.one,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  sheet: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingBottom: Spacing.four,
  },
  menuHead: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  toolbar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one, marginBottom: Spacing.two },
  colHeads: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingBottom: Spacing.one, borderBottomWidth: 1 },
  colHead: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  faces: { flexDirection: 'row', alignItems: 'center' },
  face: { borderWidth: 2, borderRadius: 13, overflow: 'hidden' },
  more: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderWidth: 1,
    borderRadius: 8,
    paddingLeft: Spacing.two,
    width: PRICE_W,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one + 2,
    fontSize: 15,
  },
  priceInput: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    fontSize: 15,
    paddingVertical: Spacing.one + 2,
    paddingRight: Spacing.two,
    outlineStyle: 'none',
  } as object,
  settings: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  setting: { gap: Spacing.one },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  step: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: Accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
