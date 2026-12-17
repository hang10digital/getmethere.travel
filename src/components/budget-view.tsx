import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FamilyFace } from '@/components/family-face';
import { PAY_APPS, usePayHandles } from '@/lib/pay-links';
import { ReceiptError, scanReceipt } from '@/lib/receipt-scan';
import {
  addExpense,
  addPayment,
  type BudgetPeople,
  EXPENSE_KINDS,
  type Expense,
  type ExpenseKind,
  expenseCost,
  expenseItem,
  expenseKind,
  isExpense,
  removeExpense,
  updateExpense,
  type BudgetSummary,
  COMMON_CURRENCIES,
  formatMoney,
  type ItemCost,
  type PersonShare,
  type PricedPlan,
  payersOf,
  guestName,
  type Guest,
  customSplit,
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
import { daysBetween, formatDay } from '@/lib/dates';
import { planById } from '@/lib/plans';
import { categoryOf, itemTime } from '@/lib/item-types';
import { shortName } from '@/lib/profile';
import type { Category, ItineraryItem, Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { PayWith } from './pay-links';
import { HoverHint } from './hover-hint';
import { ItemIcon } from './item-icon';
import { LineIcon } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';
import { Button, Chip, Segmented } from './ui';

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
  items: planItems,
  costs: planCosts,
  expenses = [],
  missingExpenses,
  budget,
  payments,
  people,
  group,
  userId,
  missingTables,
  missingSettleUp,
  missingPayers,
  missingGuests,
  groupTools,
  onOpen,
  onSetGuests,
  onError,
}: {
  trip: Trip;
  items: ItineraryItem[];
  costs: ItemCost[];
  /** Costs that aren't plans (gas, groceries, an Uber): listed and counted like plans, never on the itinerary. */
  expenses?: Expense[];
  /** trip-expenses.sql hasn't been run yet. */
  missingExpenses?: boolean;
  budget: TripBudget | null;
  payments: TripPayment[];
  /** Who the costs are split between. */
  people: BudgetPeople;
  /** Everyone on the trip, for names and photos. */
  group: User[];
  userId: string | null;
  missingTables?: boolean;
  missingSettleUp?: boolean;
  missingPayers?: boolean;
  missingGuests?: boolean;
  /**
   * The group tools (Per person, who paid, settle up, guests with someone): paid, unlocked when anyone
   * planning the trip is on a paid plan. Null while that's being checked.
   */
  groupTools: boolean | null;
  onOpen: (item: ItineraryItem) => void;
  /** Saves which guests are on a plan (on the plan itself, like Who's going). */
  onSetGuests?: (item: ItineraryItem, guestIds: string[]) => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  // Expenses join the list as made-up plans with their own prices, so every column and total treats them alike.
  const items = [...planItems, ...expenses.map(expenseItem)];
  const costs = [...planCosts, ...expenses.map(expenseCost)];
  const expenseById = new Map(expenses.map((e) => [e.id, e]));
  /** The expense being changed, or 'new' while adding one. */
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const open = (item: ItineraryItem) => {
    const e = expenseById.get(item.id);
    return e ? setEditing(e) : onOpen(item);
  };
  const currency = tripCurrency(budget, costs);
  const target = budget?.target ?? null;
  const needsRates = costs.some((c) => c.currency !== currency) || payments.some((p) => p.currency !== currency);
  const rates = useRates(currency, needsRates);
  const memberIds = [trip.ownerId, ...trip.memberIds];
  const sum = summarize(items, costs, currency, people, memberIds, rates);
  const [targetDraft, setTargetDraft] = useState<string | null>(null);
  const saveTarget = () => {
    if (targetDraft === null) return;
    const n = Number(targetDraft.replace(/[^0-9.]/g, ''));
    setTargetDraft(null);
    void save({ target: targetDraft.trim() && n > 0 ? n : null });
  };
  const isGroup = people.travellers > 1;
  const together = people.named.length > 1;
  const canSettle = together && groupTools === true;
  const userOf = (id: string) => group.find((u) => u.id === id);
  const personName = (id: string) => {
    const u = userOf(id);
    return u ? (id === userId ? 'You' : shortName(u)) : 'Someone';
  };
  // Guests have ids of their own ("g1", "g-k3x9"), so one name lookup covers people and guests.
  const guestById = new Map(people.guestList.map((g) => [g.id, g]));
  const nameOf = (id: string) => {
    const g = guestById.get(id);
    return g ? guestName(g, personName(g.host)) : personName(id);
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
        // Family members come from profiles, not the budget: the saved traveller count leaves them out.
        travellers: people.travellers - people.family,
        target,
        guestHosts: budget?.guestHosts ?? null,
        guestIds: budget?.guestIds ?? null,
        guestNames: budget?.guestNames ?? null,
        guestPicked: budget?.guestPicked ?? null,
        ...patch,
      }),
    );
  /** Guests are saved with who each one is with and their names; the traveller count follows. */
  const setGuests = (list: GuestDraft[]) =>
    save({
      guestHosts: list.map((g) => g.host),
      guestIds: list.map((g) => g.id),
      guestNames: list.map((g) => g.name ?? ''),
      guestPicked: list.map((g) => !!g.picked),
      travellers: people.named.length + list.length,
    });
  const guestDrafts: GuestDraft[] = people.guestList.filter((g) => !g.family).map((g) => ({ id: g.id, host: g.host, name: g.name, picked: g.picked }));

  const pricedById = new Map([...sum.plans, ...sum.ideas].map((p) => [p.item.id, p]));
  const ordered = [...items].sort((a, b) => `${a.day ?? '9999'}${itemTime(a)}`.localeCompare(`${b.day ?? '9999'}${itemTime(b)}`));
  const planned = ordered.filter((i) => i.day || isExpense(i));
  const ideas = ordered.filter((i) => !i.day && !isExpense(i));
  const realPlans = planned.filter((i) => !isExpense(i));
  const pricedPlans = sum.plans.filter((p) => !isExpense(p.item)).length;
  // Expense bars sit with the plan category bars under the total.
  const expenseBars = EXPENSE_KINDS.map((k) => {
    const list = sum.plans.filter((p) => isExpense(p.item) && expenseById.get(p.item.id)?.kind === k.key);
    return {
      key: k.key,
      label: k.label,
      icon: k.icon,
      count: list.length,
      total: list.reduce<number | null>((t, p) => (t === null || p.total === null ? null : t + p.total), 0),
    };
  }).filter((b) => b.count);
  const maxCat = Math.max(1, ...sum.byCategory.map((c) => c.total ?? 0), ...expenseBars.map((c) => c.total ?? 0));
  const totalText = sum.total !== null ? formatMoney(sum.total, currency) : sum.byCurrency.map((c) => formatMoney(c.amount, c.currency)).join(' + ');
  const spentShare = target && sum.total !== null ? Math.min(1, sum.total / target) : null;
  const mine = sum.shares.find((s) => s.userId && s.userId === userId);
  const even = sum.total !== null && sum.plans.length ? sum.total / people.travellers : null;

  const unpriced = planned.filter((i) => !costs.some((c) => c.itemId === i.id));
  const [show, setShow] = useState<'all' | 'todo' | 'priced'>('all');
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
      showPayer={canSettle && !missingSettleUp && (!!item.day || isExpense(item))}
      payerColumn={payerColumn}
      missingPayers={missingPayers}
      going={
        isGroup
          ? attendeesOf(
              item,
              people,
              memberSet,
              costs.find((c) => c.itemId === item.id),
            )
          : null
      }
      guestList={people.guestList}
      canPickGuests={!missingGuests}
      narrow={narrow}
      nameOf={nameOf}
      userOf={userOf}
      expense={expenseById.get(item.id)}
      onSetGuests={!expenseById.has(item.id) && onSetGuests ? (ids) => onSetGuests(item, ids) : undefined}
      onOpen={() => open(item)}
      onError={onError}
    />
  );
  const payerColumn = canSettle && !missingSettleUp;
  const costOf = (i: ItineraryItem) => costs.find((c) => c.itemId === i.id);
  const free = planned.filter((i) => costOf(i)?.amount === 0);
  // The list as asked for: only unpriced plans or everything, free ones hidden, by date or biggest price first.
  const filtered = planned.filter((i) => (show === 'todo' ? !costOf(i) : show === 'priced' ? !!costOf(i) : true) && !(hideFree && costOf(i)?.amount === 0));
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
        <View style={[styles.heroMain, narrow && { flexBasis: '100%' }]}>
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
                {people.travellers} travellers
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
          {sum.plans.length || (sum.ideas.length && sum.ideasTotal !== null) ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.one }}>
              {sum.plans.length
                ? [
                    realPlans.length ? `${pricedPlans} of ${realPlans.length} ${realPlans.length === 1 ? 'plan' : 'plans'} priced` : '',
                    expenses.length ? `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : ''}
              {sum.ideas.length && sum.ideasTotal !== null
                ? `${sum.plans.length ? ' · ' : ''}${formatMoney(sum.ideasTotal, currency)} more in priced ideas, not counted until they're on the itinerary`
                : ''}
              {sum.converted && rates ? ` · other currencies at today's rates (${rates.date})` : ''}
              {sum.converted && !rates && sum.total === null ? ' · totals stay in each currency until rates load' : ''}
            </ThemedText>
          ) : null}
        </View>

        {/* How much of the budget is used, as a small ring, with the budget itself edited in place. */}
        <View style={[styles.heroRing, narrow && { width: 'auto', flexBasis: '100%', flexDirection: 'row', justifyContent: 'flex-start', gap: Spacing.three }]}>
          {target ? (
            <>
              <Ring
                size={narrow ? 64 : 84}
                thickness={narrow ? 7 : 9}
                share={spentShare ?? 0}
                color={sum.total !== null && sum.total > target ? RED : Accent}
                track={theme.backgroundSelected}>
                <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                  {sum.total === null ? '—' : `${Math.round((sum.total / target) * 100)}%`}
                </ThemedText>
              </Ring>
            </>
          ) : null}
          <View style={{ alignItems: narrow ? 'flex-start' : 'center', gap: Spacing.one, flexShrink: 1 }}>
          {target ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, textAlign: narrow ? 'left' : 'center' }}>
                {sum.total === null
                  ? `of ${formatMoney(target, currency)}`
                  : sum.total > target
                    ? `${formatMoney(sum.total - target, currency)} over ${formatMoney(target, currency)}`
                    : `${formatMoney(target - sum.total, currency)} left of ${formatMoney(target, currency)}`}
              </ThemedText>
          ) : null}
          {targetDraft !== null ? (
            <TextInput
              autoFocus
              value={targetDraft}
              onChangeText={setTargetDraft}
              onBlur={saveTarget}
              onSubmitEditing={saveTarget}
              placeholder={`e.g. 5000 ${currency}`}
              placeholderTextColor={theme.textSecondary}
              keyboardType="decimal-pad"
              accessibilityLabel="Trip budget"
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, width: 110, fontSize: 13, paddingVertical: 4 }]}
            />
          ) : (
            <Pressable
              onPress={() => setTargetDraft(target ? String(target) : '')}
              accessibilityRole="button"
              accessibilityLabel={target ? 'Edit the trip budget' : 'Set a budget for the trip'}>
              <ThemedText type="small" style={{ fontSize: 12, color: Accent, fontWeight: '600' }}>
                {target ? '✎ Edit budget' : '+ Set a budget'}
              </ThemedText>
            </Pressable>
          )}
          </View>
        </View>

        {/* Where the money goes. */}
        {sum.plans.length ? (
          <View style={[styles.heroCats, narrow && { flexBasis: '100%' }]}>
            {[
              ...sum.byCategory
                .filter((c) => c.count)
                .map((c) => ({ key: c.category, label: LABELS[c.category], icon: categoryOf(c.category).icon, total: c.total })),
              ...expenseBars,
            ].map((c) => (
              <View key={c.key} style={{ gap: 3 }}>
                <View style={styles.catRow}>
                  <ThemedText type="small" numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>
                    {c.icon} {c.label}
                  </ThemedText>
                  <ThemedText type="smallBold" style={[styles.money, { fontSize: 13 }]}>
                    {c.total !== null ? formatMoney(c.total, currency) : '—'}
                  </ThemedText>
                </View>
                <View style={[styles.bar, { height: 4, backgroundColor: theme.backgroundSelected }]}>
                  <View style={[styles.barFill, { width: `${((c.total ?? 0) / maxCat) * 100}%`, backgroundColor: Accent }]} />
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* Every plan with its price: the list you fill in, so it comes before anything worked out from it. */}
      <View onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}>
        <Section
          title="Prices"
          right={
            narrow && !missingTables ? (
              <Button
                label="Expense"
                icon="+"
                size="sm"
                variant="tertiary"
                onPress={() => setEditing('new')}
                accessibilityLabel="Add an expense that isn't a plan, like gas, groceries or a taxi"
              />
            ) : null
          }
          hint={
            planned.length
              ? narrow
                ? 'Type each plan’s price, 0 if it’s free.'
                : [
                    'Type a price next to each plan, or 0 if it’s free.',
                    isGroup || payerColumn ? 'Rest on a column name to see what it means.' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
              : undefined
          }>
          {sum.plans.length || !missingTables ? (
            narrow ? (
              // Phones: the filters swipe sideways on one line, so none wrap onto a line of their own.
              sum.plans.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.toolbarPhone} contentContainerStyle={styles.toolbarPhoneRow}>
              {sum.plans.length ? (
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
              ) : null}
              {unpriced.length ? (
                <Segmented
                  small
                  value={show}
                  onChange={setShow}
                  accessibilityLabel="Which plans to show"
                  options={[
                    { value: 'all', label: `All (${planned.length})` },
                    { value: 'todo', label: `No price (${unpriced.length})` },
                    { value: 'priced', label: `Priced (${planned.length - unpriced.length})` },
                  ]}
                />
              ) : null}
              {free.length ? (
                <Segmented
                  small
                  value={hideFree ? 'hide' : 'show'}
                  onChange={(v) => setHideFree(v === 'hide')}
                  accessibilityLabel="Free plans"
                  options={[
                    { value: 'show', label: 'Show free' },
                    { value: 'hide', label: `Hide free (${free.length})` },
                  ]}
                />
              ) : null}
                </ScrollView>
              ) : null
            ) : (
            <View style={styles.toolbar}>
              {sum.plans.length ? (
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
              ) : null}
              {unpriced.length ? (
                <Segmented
                  small
                  value={show}
                  onChange={setShow}
                  accessibilityLabel="Which plans to show"
                  options={[
                    { value: 'all', label: `All (${planned.length})` },
                    { value: 'todo', label: `No price (${unpriced.length})` },
                    { value: 'priced', label: `Priced (${planned.length - unpriced.length})` },
                  ]}
                />
              ) : null}
              {free.length ? (
                <Segmented
                  small
                  value={hideFree ? 'hide' : 'show'}
                  onChange={(v) => setHideFree(v === 'hide')}
                  accessibilityLabel="Free plans"
                  options={[
                    { value: 'show', label: 'Show free' },
                    { value: 'hide', label: `Hide free (${free.length})` },
                  ]}
                />
              ) : null}
              {missingTables ? null : (
                <View style={{ marginLeft: 'auto' }}>
                  <Button
                    label="Add expense"
                    icon="+"
                    size="sm"
                    variant="tertiary"
                    onPress={() => setEditing('new')}
                    accessibilityLabel="Add an expense that isn't a plan, like gas, groceries or a taxi"
                  />
                </View>
              )}
            </View>
            )
          ) : null}
          {planned.length && !narrow ? (
            <View style={[styles.colHeads, { borderColor: theme.backgroundSelected }]}>
              <ColHead label="Plan" hint="Everything on the itinerary. Tap a plan to open it and change who's on it." style={{ flex: 1, paddingLeft: 38 }} />
              {isGroup ? (
                <>
                  <ColHead
                    label="Who owes"
                    hint="Everyone on this plan, who each owe a share of its price (a guest's share is covered by the person they're with). Tap the faces to see each person's share, or set custom amounts."
                    style={{ width: GOING_W }}
                  />
                  <ColHead
                    label="Price is"
                    hint="Total: the price is for everyone on the plan, split between them. Each: the price is per person."
                    style={{ width: TOGGLE_W }}
                    center
                  />
                </>
              ) : null}
              <ColHead
                label={sort === 'price' ? 'Price ↓' : 'Price'}
                hint="What the plan costs. Type 0 if it's free; clear it to take the price off."
                style={{ width: PRICE_W }}
                right
              />
              {payerColumn ? (
                <ColHead
                  label="Paid by"
                  hint="Who paid for this plan. Everyone who owes on it pays them back in Settle up. Several people can pay, evenly or with custom amounts."
                  style={{ width: PAYER_W }}
                  center
                  alignHint="right"
                />
              ) : null}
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
              name={s.userId ? nameOf(s.userId) : s.guestId ? nameOf(s.guestId) : ''}
              note={
                s.guestId && s.guestOf
                  ? (guestById.get(s.guestId)?.name ? `${personName(s.guestOf) === 'You' ? 'Your' : `${personName(s.guestOf)}’s`} guest · ` : '') +
                    'covered by ' +
                    (personName(s.guestOf) === 'You' ? 'you' : personName(s.guestOf))
                  : undefined
              }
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
          <SettleUpSection trip={trip} sum={sum} settle={settle} payments={payments} nameOf={nameOf} userOf={userOf} userId={userId} onError={onError} />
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
              <GuestList people={people} userId={userId} nameOf={personName} userOf={userOf} canName={!missingGuests} onChange={setGuests} />
            ) : (
              <>
                <Step label="−" more={false} onPress={() => people.guests > 0 && setGuests(guestDrafts.slice(0, -1))} />
                <ThemedText type="smallBold" style={{ minWidth: 24, textAlign: 'center' }}>
                  {people.travellers}
                </ThemedText>
                <Step
                  label="+"
                  more
                  onPress={() => people.travellers < 50 && setGuests([...guestDrafts, { id: newGuestId(), host: trip.ownerId, name: null }])}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  {people.family
                    ? `Includes your family on this trip: ${people.guestList
                        .filter((g) => g.family)
                        .map((g) => g.name)
                        .join(', ')}. `
                    : ''}
                  Per-person prices count once for each. Invite people to the trip to split plans between them.
                </ThemedText>
              </>
            )}
          </View>
        </View>
      </View>
      {editing ? (
        <ExpenseSheet
          key={editing === 'new' ? 'new' : editing.id}
          trip={trip}
          expense={editing === 'new' ? null : editing}
          currency={currency}
          people={together ? people.named : []}
          userOf={userOf}
          nameOf={nameOf}
          missing={!!missingExpenses}
          onClose={() => setEditing(null)}
          onError={onError}
        />
      ) : null}
    </View>
  );
}

/** Adding or changing an expense: what it was, how much, what kind, which day and who it's for. */
function ExpenseSheet({
  trip,
  expense,
  currency,
  people,
  userOf,
  nameOf,
  missing,
  onClose,
  onError,
}: {
  trip: Trip;
  expense: Expense | null;
  currency: string;
  /** People it can be split between (empty on solo trips). */
  people: string[];
  userOf: (id: string) => User | undefined;
  nameOf: (id: string) => string;
  missing: boolean;
  onClose: () => void;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 600;
  const swipe = useSwipeDown(onClose, phone);
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const today = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState(expense?.title ?? '');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [cur, setCur] = useState(expense?.currency ?? currency);
  const [kind, setKind] = useState<ExpenseKind>(expense?.kind ?? 'food');
  const [day, setDay] = useState<string | null>(expense ? expense.day : days.includes(today) ? today : null);
  const [who, setWho] = useState<string[] | null>(expense?.who ?? null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const value = Number(amount.replace(/[^0-9.]/g, ''));
  const ok = title.trim().length > 0 && amount.trim() !== '' && Number.isFinite(value) && /^[A-Z]{3}$/.test(cur);
  const going = who ?? people;
  const toggleWho = (id: string) => {
    const next = going.includes(id) ? going.filter((x) => x !== id) : [...going, id];
    if (!next.length) return;
    setWho(next.length === people.length ? null : people.filter((p) => next.includes(p)));
  };
  const run = async (p: Promise<unknown>) => {
    setBusy(true);
    try {
      await p;
      onError(null);
      onClose();
    } catch (e) {
      onError((e as Error).message);
      setBusy(false);
    }
  };
  // A photo of a receipt fills the form in; nothing is added until it's checked and saved.
  const scan = async () => {
    setScanning(true);
    try {
      const read = await scanReceipt(trip.id);
      if (!read) return;
      if (read.title) setTitle(read.title);
      if (read.amount) setAmount(String(read.amount));
      if (read.currency) setCur(read.currency);
      setKind(read.kind);
      if (read.day && days.includes(read.day)) setDay(read.day);
      onError(null);
    } catch (e) {
      onError(e instanceof ReceiptError && e.noCredits ? 'You’re out of Travel credits. You can top up from Plan & billing.' : (e as Error).message);
    } finally {
      setScanning(false);
    }
  };
  const submit = () => {
    if (!ok || busy) return;
    const fields = { title: title.trim(), kind, day, who, amount: value, currency: cur };
    void run(
      expense
        ? updateExpense(trip.id, expense.id, fields)
        : addExpense({ ...fields, tripId: trip.id, perPerson: false, paidBy: null, payers: null, oweSplit: null, paidSplit: null, guests: null }),
    );
  };
  const label = (text: string) => (
    <ThemedText type="small" themeColor="textSecondary" style={styles.phoneLabel}>
      {text}
    </ThemedText>
  );
  return (
    <Modal visible transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, styles.backdropPhone, !phone && styles.backdropCenter]} onPress={onClose} accessibilityLabel="Close">
        <Pressable
          ref={swipe}
          onPress={() => {}}
          style={[
            styles.menu,
            styles.expenseSheet,
            { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
            phone ? styles.sheet : { width: 460 },
          ]}>
          {phone ? <SheetGrab onClose={onClose} /> : null}
          <ScrollView contentContainerStyle={{ gap: Spacing.three, padding: Spacing.three, paddingTop: phone ? 0 : Spacing.three }}>
            <View style={{ gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                {expense ? 'Change expense' : 'Add an expense'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                For anything that isn’t a plan: gas, groceries, a taxi, something paid after the fact. It counts toward the total and settling up, and stays off
                the itinerary.
              </ThemedText>
            </View>
            {!expense ? (
              <View style={{ alignSelf: 'flex-start', gap: 2 }}>
                <Button label={scanning ? 'Reading the receipt…' : 'Scan a receipt'} size="sm" variant="secondary" disabled={scanning} onPress={scan} />
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  Pick a photo of the receipt and we’ll fill this in. Uses a few Travel credits; the photo isn’t kept.
                </ThemedText>
              </View>
            ) : null}
            {missing ? (
              <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small">Expenses need a quick database update first: run trip-expenses.sql in the Supabase SQL Editor.</ThemedText>
              </View>
            ) : null}
            <View style={{ gap: Spacing.one }}>
              {label('What for')}
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Groceries for the apartment"
                placeholderTextColor={theme.textSecondary}
                maxLength={120}
                autoFocus={!expense && !phone}
                accessibilityLabel="What the expense was for"
                style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
            </View>
            <View style={{ gap: Spacing.one }}>
              {label('Amount')}
              <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  onSubmitEditing={submit}
                  placeholder="0.00"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="decimal-pad"
                  accessibilityLabel="Amount"
                  style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.backgroundSelected }]}
                />
                <TextInput
                  value={cur}
                  onChangeText={(t) =>
                    setCur(
                      t
                        .toUpperCase()
                        .replace(/[^A-Z]/g, '')
                        .slice(0, 3),
                    )
                  }
                  autoCapitalize="characters"
                  accessibilityLabel="Currency"
                  style={[styles.input, { width: 72, textAlign: 'center', color: theme.text, borderColor: theme.backgroundSelected }]}
                />
              </View>
            </View>
            <View style={{ gap: Spacing.one }}>
              {label('Kind')}
              <View style={styles.chips}>
                {EXPENSE_KINDS.map((k) => (
                  <Chip key={k.key} label={`${k.icon} ${k.key === 'other' ? 'Other' : k.label}`} selected={kind === k.key} onPress={() => setKind(k.key)} />
                ))}
              </View>
            </View>
            {days.length ? (
              <View style={{ gap: Spacing.one }}>
                {label('Day')}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  <Chip label="No day" selected={day === null} onPress={() => setDay(null)} />
                  {days.map((d) => (
                    <Chip key={d} label={formatDay(d)} selected={day === d} onPress={() => setDay(d)} />
                  ))}
                </ScrollView>
              </View>
            ) : null}
            {people.length > 1 ? (
              <View style={{ gap: Spacing.one }}>
                {label('Who it’s for')}
                <View style={styles.chips}>
                  <Chip label="Everyone" selected={who === null} onPress={() => setWho(null)} />
                  {people.map((id) => {
                    const u = userOf(id);
                    return <Chip key={id} label={nameOf(id)} user={u} selected={who !== null && going.includes(id)} onPress={() => toggleWho(id)} />;
                  })}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Pick who paid and any guests from the list once it’s added, like any plan.
                </ThemedText>
              </View>
            ) : null}
            <View style={[styles.controls, { justifyContent: 'space-between' }]}>
              {expense ? (
                <Button label="Remove" variant="dangerOutline" size="sm" onPress={() => void run(removeExpense(trip.id, expense.id))} disabled={busy} />
              ) : (
                <View />
              )}
              <View style={[styles.controls, { gap: Spacing.two }]}>
                <Button label="Cancel" variant="tertiary" size="sm" onPress={onClose} />
                <Button label={expense ? 'Save' : 'Add expense'} size="sm" onPress={submit} disabled={!ok || busy || missing} />
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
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
function ShareRow({ share, currency, user, name, note }: { share: PersonShare; currency: string; user?: User; name: string; note?: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.shareRow, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => setOpen(!open)} style={styles.shareHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        {user ? <Avatar user={user} size={28} /> : <GuestBadge name={name} size={28} />}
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
            {note ? `${note} · ` : ''}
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
  userId,
  onError,
}: {
  trip: Trip;
  sum: BudgetSummary;
  settle: SettleUp;
  payments: TripPayment[];
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  userId: string | null;
  onError: (message: string | null) => void;
}) {
  const theme = useTheme();
  const phone = useWindowDimensions().width < 640;
  const { currency } = sum;
  const who = (id: string) => (nameOf(id) === 'You' ? 'you' : nameOf(id));
  // Venmo / PayPal / Wise usernames of the people paying or getting paid, for one-tap payment links.
  const pay = usePayHandles([...new Set([...(userId ? [userId] : []), ...s.transfers.flatMap((t) => [t.from, t.to])])], true);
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
              s.transfers.map((t) => {
                const key = `${t.from}>${t.to}`;
                const markPaid = (
                  <Pressable
                    onPress={() => busy === null && record(t.from, t.to, t.amount)}
                    hitSlop={6}
                    style={[phone ? styles.quietButton : styles.smallButton, { borderColor: Accent, opacity: busy === key ? 0.5 : 1 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Mark ${nameOf(t.from)} paying ${nameOf(t.to)} as done`}>
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '700', fontSize: phone ? 13 : undefined }}>
                      {phone ? '✓ Mark paid' : 'Mark paid'}
                    </ThemedText>
                  </Pressable>
                );
                return (
                  <View key={key} style={{ gap: 2 }}>
                    <View style={styles.transfer}>
                      {userOf(t.from) ? <Avatar user={userOf(t.from)!} size={26} /> : null}
                      <ThemedText numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
                        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                          {nameOf(t.from)}
                        </ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {nameOf(t.from) === 'You' ? ' pay ' : ' pays '}
                        </ThemedText>
                        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                          {who(t.to)}
                        </ThemedText>
                      </ThemedText>
                      <ThemedText type="smallBold" style={[styles.money, { fontSize: 16 }]}>
                        {formatMoney(t.amount, currency)}
                      </ThemedText>
                      {phone ? null : markPaid}
                    </View>
                    {phone ? <View style={{ alignItems: 'flex-end' }}>{markPaid}</View> : null}
                    {t.from === userId ? (
                      <PayWith handles={pay.handles[t.to]} amount={t.amount} currency={currency} note={`${trip.title} (getmethere.travel)`} />
                    ) : null}
                  </View>
                );
              })
            ) : (
              <ThemedText type="smallBold">✓ Everyone&apos;s square.</ThemedText>
            )}
            {/* Guests aren't in the group's sums (their person covers them), so each gets a line to pay their person back. */}
            {s.guests.length ? (
              <View style={phone ? { gap: 4 } : [styles.guestDebts, { borderColor: theme.backgroundSelected }]}>
                {s.guests.map((g) => (
                  <View key={g.guestId} style={styles.transfer}>
                    <GuestBadge name={nameOf(g.guestId)} size={20} />
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
                      {nameOf(g.guestId)} (guest) owes {who(g.host)}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.money}>
                      {formatMoney(g.amount, currency)}
                    </ThemedText>
                  </View>
                ))}
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  Already covered by their person above.
                </ThemedText>
              </View>
            ) : null}
          </View>

          {userId && !pay.missing ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, rowGap: 2 }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
                {Object.keys(pay.handles[userId] ?? {}).length
                  ? `Your payment links: ${PAY_APPS.filter((a) => pay.handles[userId]?.[a.key]).map((a) => a.label).join(' · ')}`
                  : 'No payment links yet, so friends can’t pay you in one tap.'}
              </ThemedText>
              <Pressable onPress={() => router.push('/settings/account')} hitSlop={6} accessibilityRole="link">
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700', fontSize: 13 }}>
                  {Object.keys(pay.handles[userId] ?? {}).length ? 'Edit in settings' : 'Add in settings'}
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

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
              <ThemedText type="smallBold" style={{ marginBottom: 2 }}>Payments made</ThemedText>
              {payments.map((p) => (
                <View key={p.id} style={[styles.payment, { gap: Spacing.two, paddingVertical: 6 }]}>
                  {userOf(p.from) ? <Avatar user={userOf(p.from)!} size={24} /> : null}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
                      {nameOf(p.from)} → {who(p.to)}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                      {new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </ThemedText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <ThemedText type="smallBold" style={styles.money}>
                      {formatMoney(p.amount, p.currency)}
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
                      <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline', fontSize: 12 }}>
                        Undo
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Section>
  );
}

/**
 * Guests not on Getmethere, each with the person they're with: that person's share covers theirs when
 * settling up. A new guest starts with whoever adds them; tap a name to move a guest to someone else.
 */
function GuestList({
  people,
  userId,
  nameOf,
  userOf,
  canName,
  onChange,
}: {
  people: BudgetPeople;
  userId: string | null;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  /** Names can be saved (budget-guests.sql has been run). */
  canName: boolean;
  onChange: (guests: GuestDraft[]) => void;
}) {
  const theme = useTheme();
  const adder = userId && people.named.includes(userId) ? userId : people.named[0];
  const list: GuestDraft[] = people.guestList.filter((g) => !g.family).map((g) => ({ id: g.id, host: g.host, name: g.name, picked: g.picked }));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const saveName = (id: string) => {
    const text = drafts[id];
    if (text === undefined) return;
    setDrafts(({ [id]: _, ...rest }) => rest);
    const name = text.trim().slice(0, 40) || null;
    if (name !== (list.find((g) => g.id === id)?.name ?? null)) onChange(list.map((g) => (g.id === id ? { ...g, name } : g)));
  };
  return (
    <View style={{ gap: Spacing.two, flex: 1 }}>
      <ThemedText type="small" themeColor="textSecondary">
        Guests aren’t on Getmethere; their person covers their share. Pick which plans they join in each plan’s Who’s going. {people.named.length} on the trip
        {people.maybes.size ? ` (${people.maybes.size} maybe)` : ''}
        {people.guests ? ` + ${people.guests} ${people.guests === 1 ? 'guest' : 'guests'}` : ''}
        {people.family ? ` + ${people.family} family` : ''} = {people.travellers} travellers.
      </ThemedText>
      {people.guestList.filter((g) => g.family).map((g) => (
        <View key={g.id} style={[styles.guestRow, { borderColor: theme.backgroundSelected }]}>
          <FamilyFace member={{ ...g.family!, name: g.name ?? '' }} size={26} />
          <ThemedText type="small" style={{ fontWeight: '600', minWidth: 120 }}>
            {g.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            {g.host === userId ? 'Your family' : `${nameOf(g.host)}’s family`} · on the trip from {g.host === userId ? 'your' : 'their'} profile. Pick their plans in each plan’s Who’s going.
          </ThemedText>
        </View>
      ))}
      {people.guestList.filter((g) => !g.family).map((g) => (
        <View key={g.id} style={[styles.guestRow, { borderColor: theme.backgroundSelected }]}>
          <GuestBadge name={guestName(g, nameOf(g.host))} size={26} />
          {canName ? (
            <TextInput
              value={drafts[g.id] ?? g.name ?? ''}
              onChangeText={(t) => setDrafts({ ...drafts, [g.id]: t })}
              onBlur={() => saveName(g.id)}
              onSubmitEditing={() => saveName(g.id)}
              placeholder={guestName({ ...g, name: null }, nameOf(g.host))}
              placeholderTextColor={theme.textSecondary}
              maxLength={40}
              accessibilityLabel="Guest's name"
              style={[styles.input, styles.guestName, { color: theme.text, borderColor: theme.backgroundSelected }]}
            />
          ) : (
            <ThemedText type="small" style={{ fontWeight: '600', minWidth: 120 }}>
              {guestName(g, nameOf(g.host))}
            </ThemedText>
          )}
          <View style={styles.guestWith}>
            <ThemedText type="small" themeColor="textSecondary">
              with
            </ThemedText>
            <Popover
              label={`${guestName(g, nameOf(g.host))} is with ${nameOf(g.host)}. Change who they're with`}
              hint="Who they're with"
              width={220}
              trigger={
                <View style={[styles.hostPick, { borderColor: theme.backgroundSelected }]}>
                  {userOf(g.host) ? <Avatar user={userOf(g.host)!} size={18} /> : null}
                  <ThemedText type="small" numberOfLines={1}>
                    {nameOf(g.host)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 10 }}>
                    ▼
                  </ThemedText>
                </View>
              }>
              {(close) => (
                <View>
                  {people.named.map((id) => (
                    <Pressable
                      key={id}
                      onPress={() => {
                        close();
                        if (id !== g.host) onChange(list.map((x) => (x.id === g.id ? { ...x, host: id } : x)));
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: id === g.host }}
                      style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: theme.backgroundElement }]}>
                      {userOf(id) ? <Avatar user={userOf(id)!} size={20} /> : null}
                      <ThemedText type="small" style={{ flex: 1, fontWeight: id === g.host ? '700' : '400' }}>
                        {nameOf(id)}
                      </ThemedText>
                      {id === g.host ? <ThemedText type="small">✓</ThemedText> : null}
                    </Pressable>
                  ))}
                </View>
              )}
            </Popover>
          </View>
          <Segmented
            small
            value={g.picked ? 'picked' : 'all'}
            onChange={(v) => onChange(list.map((x) => (x.id === g.id ? { ...x, picked: v === 'picked' } : x)))}
            accessibilityLabel={`Which plans ${guestName(g, nameOf(g.host))} joins`}
            options={[
              {
                value: 'all',
                label: g.host === userId ? 'All your plans' : 'All their plans',
                accessibilityLabel: 'Comes along to every plan their person is on',
              },
              { value: 'picked', label: 'Only picked', accessibilityLabel: 'Only on plans you pick under Who owes' },
            ]}
          />
          <Pressable
            onPress={() => onChange(list.filter((x) => x.id !== g.id))}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${guestName(g, nameOf(g.host))}`}
            hitSlop={8}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.removeGuest,
              (pressed || hovered) && { backgroundColor: theme.backgroundSelected },
            ]}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 14, lineHeight: 16 }}>
              ✕
            </ThemedText>
          </Pressable>
        </View>
      ))}
      {people.travellers < 50 ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label="Add a guest" icon="+" size="sm" variant="tertiary" onPress={() => onChange([...list, { id: newGuestId(), host: adder, name: null }])} />
        </View>
      ) : null}
    </View>
  );
}

type GuestDraft = { id: string; host: string; name: string | null; picked?: boolean };

/** A new guest's id: short, random, never like a user id. */
const newGuestId = () => `g-${Math.random().toString(36).slice(2, 8)}`;

/** A guest's round badge: the first letter of their name on grey, since they have no photo. */
function GuestBadge({ name, size = 22 }: { name: string; size?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.guestBadge, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: size * 0.45, lineHeight: size * 0.6, fontWeight: '700', color: theme.textSecondary }}>
        {name.trim().charAt(0).toUpperCase() || 'G'}
      </ThemedText>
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
 * leave the box; clearing it takes the price off. On phones each plan gets more room: title and price on top, the details full width under them.
 */
function PriceRow({
  item,
  cost,
  priced,
  currency,
  people,
  showPayer,
  payerColumn,
  missingPayers,
  going,
  guestList,
  canPickGuests,
  narrow,
  nameOf,
  userOf,
  expense,
  onSetGuests,
  onOpen,
  onError,
}: {
  item: ItineraryItem;
  /** Saves the plan's guests on the plan itself; expenses keep theirs on the price. */
  onSetGuests?: (guestIds: string[]) => void;
  /** Set when this row is an expense rather than a plan. */
  expense?: Expense;
  cost?: ItemCost;
  priced?: PricedPlan;
  currency: string;
  people: BudgetPeople;
  showPayer: boolean;
  /** The list has a Paid column, so rows without a payer keep its space. */
  payerColumn: boolean;
  /** payers.sql hasn't been run: one payer per price. */
  missingPayers?: boolean;
  /** Who's on the plan and owes a part of it (group trips), shown as faces in the Who owes column. */
  going: { userIds: string[]; guestIds: string[]; guests: number } | null;
  /** Every guest on the trip, to pick which are on this plan. */
  guestList: Guest[];
  /** Guests can be picked per plan (budget-guests.sql has been run). */
  canPickGuests: boolean;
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
        cost={cost}
        groupAmount={priced?.groupAmount ?? cost.amount}
        payers={payers}
        several={!missingPayers}
        title={item.title}
        nameOf={nameOf}
        userOf={userOf}
        // A new set of payers starts as an even split.
        onPick={(ids) => void run(setItemCost(item.tripId, item.id, { ...cost, payers: ids.length ? ids : null, paidSplit: null }))}
        onSplit={(split) => void run(setItemCost(item.tripId, item.id, { ...cost, paidSplit: split }))}
      />
    ) : null;
  const owes = going ? (
    <OwesButton
      item={item}
      cost={cost}
      priced={priced}
      going={going}
      label={who}
      canCustom={showPayer && !missingPayers}
      nameOf={nameOf}
      userOf={userOf}
      onOpen={onOpen}
      onSave={(split) => cost && void run(setItemCost(item.tripId, item.id, { ...cost, oweSplit: split }))}
      guestList={canPickGuests ? guestList : []}
      // A new set of guests starts as an even split.
      onGuests={(ids) => {
        if (!cost) return;
        if (!onSetGuests) return void run(setItemCost(item.tripId, item.id, { ...cost, guests: ids, oweSplit: null }));
        onSetGuests(ids);
        if (cost.oweSplit) void run(setItemCost(item.tripId, item.id, { ...cost, oweSplit: null }));
      }}
    />
  ) : null;
  // A custom split that no longer adds up to the price (the price changed after it was set).
  const offBy = (split: Record<string, number> | null | undefined) => {
    const c = customSplit(split);
    if (!c || !priced) return false;
    return Math.abs(Object.values(c).reduce((t, v) => t + v, 0) - priced.groupAmount) >= 0.01;
  };
  const splitWarning = cost && (offBy(cost.oweSplit) || (payersOf(cost).length > 1 && offBy(cost.paidSplit)));
  const priceBox = (
    <View
      style={[
        styles.priceBox,
        {
          borderColor: theme.backgroundSelected,
          backgroundColor: theme.background,
        },
        narrow && styles.priceBoxPhone,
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

  const plan = (
    <Pressable onPress={onOpen} style={styles.priceItem} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`}>
      <View style={[styles.icon, { backgroundColor: AccentTint }]}>
        {expense ? <ThemedText style={{ fontSize: 13 }}>{expenseKind(expense.kind).icon}</ThemedText> : <ItemIcon item={item} size={14} />}
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
          {item.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }} numberOfLines={narrow ? 2 : 1}>
          {[
            expense
              ? [item.day ? formatDay(item.day) : '', expenseKind(expense.kind).label].filter(Boolean).join(' · ')
              : item.day
                ? formatDay(item.day)
                : 'Idea',
            going ? '' : who,
            priced?.custom ? 'custom split' : maths,
          ]
            .filter(Boolean)
            .join(' · ')}
        </ThemedText>
        {splitWarning ? (
          <ThemedText type="small" style={{ fontSize: 12, color: RED }}>
            Custom amounts don&apos;t add up to the price any more
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
  if (narrow) {
    // Phones: a roomy item, not a squeezed row. The title (up to two lines) and the price box share the top
    // line; under them, full width, the date and the per-person maths, then who owes, Total/Each and who paid,
    // always shown so nothing hides behind a toggle.
    const when = expense
      ? [item.day ? formatDay(item.day) : '', expenseKind(expense.kind).label].filter(Boolean).join(' · ')
      : item.day
        ? formatDay(item.day)
        : 'Idea';
    const sums = priced?.custom ? 'Custom split' : maths;
    const split = cost && (owes || toggle || payer);
    return (
      <View style={[styles.phoneItem, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.phoneTop}>
          <Pressable onPress={onOpen} style={styles.phoneTitle} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`}>
            <View style={[styles.icon, { backgroundColor: AccentTint }]}>
              {expense ? <ThemedText style={{ fontSize: 13 }}>{expenseKind(expense.kind).icon}</ThemedText> : <ItemIcon item={item} size={14} />}
            </View>
            <ThemedText numberOfLines={2} style={styles.phoneTitleText}>
              {item.title}
            </ThemedText>
          </Pressable>
          {priceBox}
        </View>
        <View style={styles.phoneBody}>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
            {[when, going ? '' : who].filter(Boolean).join(' · ')}
            {sums ? (
              <ThemedText type="small" style={{ fontSize: 13, fontWeight: '600' }}>
                {`${when || (!going && who) ? ' · ' : ''}${sums}`}
              </ThemedText>
            ) : null}
          </ThemedText>
          {splitWarning ? (
            <ThemedText type="small" style={{ fontSize: 12, color: RED }}>
              Custom amounts don&apos;t add up to the price any more
            </ThemedText>
          ) : null}
          {split ? (
            <View style={styles.phoneSplit}>
              {owes ? (
                <View style={styles.phoneControl}>
                  <LineIcon name="users" size={13} color={theme.textSecondary} />
                  {owes}
                </View>
              ) : null}
              {toggle}
              {payer ? (
                <View style={[styles.phoneControl, { marginLeft: 'auto' }]}>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                    Paid by
                  </ThemedText>
                  {payer}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.priceRow, { borderColor: theme.backgroundSelected }]}>
      <View style={{ flex: 1 }}>{plan}</View>
      {/* Fixed-width columns, so every row lines up under the headers. */}
      <View style={styles.controls}>
        {going ? (
          <>
            <View style={{ width: GOING_W, alignItems: 'flex-start' }}>{owes}</View>
            <View style={{ width: TOGGLE_W, alignItems: 'center' }}>{toggle}</View>
          </>
        ) : null}
        {priceBox}
        {payerColumn ? <View style={{ width: PAYER_W, alignItems: 'center' }}>{payer}</View> : null}
      </View>
    </View>
  );
}

const PAYER_SIZE = 28;

/** A column header with a dotted underline; resting on it explains the column. */
function ColHead({
  label,
  hint,
  style,
  center,
  right,
  alignHint = 'left',
}: {
  label: string;
  hint: string;
  style: { flex?: number; width?: number; paddingLeft?: number };
  center?: boolean;
  right?: boolean;
  alignHint?: 'left' | 'right';
}) {
  return (
    <View style={[style, { alignItems: center ? 'center' : right ? 'flex-end' : 'flex-start' }, right && { paddingRight: Spacing.two }]}>
      <HoverHint label={hint} below align={alignHint}>
        <ThemedText type="small" themeColor="textSecondary" style={[styles.colHead, styles.colHeadHint]}>
          {label}
        </ThemedText>
      </HoverHint>
    </View>
  );
}
// Column widths on wide screens, shared by the headers and the rows.
const GOING_W = 104;
const TOGGLE_W = 100;
const PAYER_W = 64;
const PRICE_W = 116;

/**
 * A small panel that opens from a tap on `trigger`: under it on wide screens, as a sheet on phones.
 * A tap outside closes it.
 */
function Popover({
  trigger,
  label,
  hint,
  children,
  width: panelWidth = 280,
}: {
  trigger: React.ReactNode;
  /** Screen-reader label for the trigger. */
  label: string;
  /** Hover label for the trigger. */
  hint: string;
  children: (close: () => void) => React.ReactNode;
  width?: number;
}) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const phone = width < 600;
  const anchor = useRef<React.ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const close = () => setAt(null);
  const swipe = useSwipeDown(close, phone);
  const open = () =>
    anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      // Open upward when the trigger sits in the bottom half of the window.
      const up = y > height / 2;
      setAt({ ...(up ? { bottom: height - y + 6 } : { top: y + h + 6 }), right: Math.max(Spacing.three, width - (x + w)) });
    });
  return (
    <View ref={anchor} collapsable={false}>
      <HoverHint label={hint} align="right">
        <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: !!at }} hitSlop={6}>
          {trigger}
        </Pressable>
      </HoverHint>
      <Modal visible={!!at} transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={close}>
        <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={close} accessibilityLabel="Close">
          <Pressable
            ref={swipe}
            onPress={() => {}}
            accessibilityRole="menu"
            style={[
              styles.menu,
              { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
              phone
                ? styles.sheet
                : { position: 'absolute', top: at?.top, bottom: at?.bottom, right: at?.right ?? 0, width: panelWidth, maxHeight: height - 32 },
            ]}>
            {phone ? <SheetGrab onClose={close} /> : null}
            <ScrollView>{children(close)}</ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/**
 * A ring filled clockwise from the top to `share` (0 to 1), drawn with two clipped half rings so it needs no
 * SVG. Children sit in the middle.
 */
function Ring({
  size,
  thickness,
  share,
  color,
  track,
  children,
}: {
  size: number;
  thickness: number;
  share: number;
  color: string;
  track: string;
  children?: React.ReactNode;
}) {
  const p = Math.max(0, Math.min(1, share));
  const circle = { position: 'absolute' as const, top: 0, width: size, height: size, borderRadius: size / 2, borderWidth: thickness };
  // One half of the ring, rotated by `deg` and seen through a window on the other side.
  const half = (side: 'right' | 'left', deg: number) => (
    <View style={{ position: 'absolute', top: 0, left: side === 'right' ? size / 2 : 0, width: size / 2, height: size, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, left: side === 'right' ? -size / 2 : 0, width: size, height: size, transform: [{ rotate: `${deg}deg` }] }}>
        <View style={{ position: 'absolute', top: 0, left: side === 'right' ? 0 : size / 2, width: size / 2, height: size, overflow: 'hidden' }}>
          <View style={[circle, { left: side === 'right' ? 0 : -size / 2, borderColor: color }]} />
        </View>
      </View>
    </View>
  );
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}>
      <View style={[circle, { left: 0, borderColor: track }]} />
      {p > 0 ? half('right', Math.min(p, 0.5) * 360) : null}
      {p > 0.5 ? half('left', (p - 0.5) * 360) : null}
      {children}
    </View>
  );
}

/** Small overlapping faces with "+N" past `max`. */
function FaceStack({ users, guests = [], extra = 0, size = 22, max = 4 }: { users: User[]; guests?: string[]; extra?: number; size?: number; max?: number }) {
  const theme = useTheme();
  const shown = users.slice(0, max);
  const shownGuests = guests.slice(0, Math.max(0, max - shown.length));
  const more = users.length - shown.length + guests.length - shownGuests.length + extra;
  return (
    <View style={styles.faces}>
      {shown.map((u, i) => (
        <View key={u.id} style={[styles.face, { borderColor: theme.background, marginLeft: i ? -6 : 0 }]}>
          <Avatar user={u} size={size} />
        </View>
      ))}
      {shownGuests.map((g, i) => (
        <View key={`${g}${i}`} style={[styles.face, { borderColor: theme.background, marginLeft: shown.length || i ? -6 : 0 }]}>
          <GuestBadge name={g} size={size} />
        </View>
      ))}
      {more > 0 ? (
        <View
          style={[
            styles.face,
            styles.more,
            {
              width: size + 4,
              height: size + 4,
              borderColor: theme.background,
              backgroundColor: theme.backgroundSelected,
              marginLeft: shown.length + shownGuests.length ? -6 : 0,
            },
          ]}>
          <ThemedText type="small" style={{ fontSize: 10, fontWeight: '700' }}>
            +{more}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const money2 = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Even or Custom amounts for a list of people: who owes what on a plan, or who paid what. Even shows each
 * person's equal part; Custom gives each an amount box, and Save only turns on once they add up to the price.
 */
function SplitEditor({
  ids,
  total,
  currency,
  value,
  evenOf,
  extraLine,
  nameOf,
  userOf,
  onSave,
}: {
  ids: string[];
  /** The amount the split must add up to, in `currency`. */
  total: number;
  currency: string;
  value: Record<string, number> | null | undefined;
  /** Each person's part when it's even. */
  evenOf: (id: string) => number;
  /** A line under the people, e.g. guests. */
  extraLine?: string;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onSave: (split: Record<string, number> | null) => void;
}) {
  const theme = useTheme();
  const saved = customSplit(value);
  const [mode, setMode] = useState<'even' | 'custom'>(saved ? 'custom' : 'even');
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(ids.map((id) => [id, money2(saved ? (saved[id] ?? 0) : evenOf(id))])));
  const sum = ids.reduce((t, id) => t + (Number(draft[id]?.replace(/[^0-9.]/g, '')) || 0), 0);
  const left = Math.round((total - sum) * 100) / 100;
  const parsed = Object.fromEntries(ids.map((id) => [id, Number(draft[id]?.replace(/[^0-9.]/g, '')) || 0]));
  const changed = !saved || ids.some((id) => Math.abs((saved[id] ?? 0) - parsed[id]) >= 0.005);
  const savedOff = saved ? Math.abs(ids.reduce((t, id) => t + (saved[id] ?? 0), 0) - total) >= 0.01 : false;
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={[styles.menuHead, { paddingTop: 0 }]}>
        <Segmented
          small
          value={mode}
          onChange={(m) => {
            setMode(m);
            if (m === 'even' && saved) onSave(null);
          }}
          accessibilityLabel="Split evenly or set amounts"
          options={[
            { value: 'even', label: 'Even' },
            { value: 'custom', label: 'Custom amounts' },
          ]}
        />
      </View>
      {ids.map((id) => {
        const u = userOf(id);
        return (
          <View key={id} style={[styles.menuItem, { paddingVertical: Spacing.one + 2 }]}>
            {u ? <Avatar user={u} size={24} /> : <GuestBadge name={nameOf(id)} size={24} />}
            <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
              {nameOf(id)}
            </ThemedText>
            {mode === 'even' ? (
              <ThemedText type="small" style={styles.money}>
                {formatMoney(evenOf(id), currency)}
              </ThemedText>
            ) : (
              <TextInput
                value={draft[id] ?? ''}
                onChangeText={(t) => setDraft({ ...draft, [id]: t })}
                keyboardType="decimal-pad"
                accessibilityLabel={`Amount for ${nameOf(id)}`}
                style={[styles.input, styles.splitInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
            )}
          </View>
        );
      })}
      {extraLine ? (
        <ThemedText type="small" themeColor="textSecondary" style={[styles.menuHead, { fontSize: 12, paddingVertical: 0 }]}>
          {extraLine}
        </ThemedText>
      ) : null}
      {mode === 'custom' ? (
        <View style={[styles.menuHead, { flexDirection: 'row', alignItems: 'center', gap: Spacing.two }]}>
          <ThemedText type="small" style={{ flex: 1, fontSize: 12, color: Math.abs(left) < 0.01 ? GREEN : RED, fontWeight: '600' }}>
            {Math.abs(left) < 0.01
              ? `Adds up to ${formatMoney(total, currency)}`
              : left > 0
                ? `${formatMoney(left, currency)} left of ${formatMoney(total, currency)}`
                : `${formatMoney(-left, currency)} over ${formatMoney(total, currency)}`}
          </ThemedText>
          <Button label="Save" size="sm" variant="secondary" disabled={Math.abs(left) >= 0.01 || !changed} onPress={() => onSave(parsed)} />
        </View>
      ) : null}
      {mode === 'custom' && savedOff ? (
        <ThemedText type="small" style={[styles.menuHead, { fontSize: 12, color: RED, paddingVertical: 0 }]}>
          The price changed since these amounts were set. Fix them so they add up, or switch back to Even.
        </ThemedText>
      ) : null}
    </View>
  );
}

/**
 * Who owes on a plan, as faces in the Who owes column. Tapping them shows what each person owes, split
 * evenly or set by hand.
 */
function OwesButton({
  item,
  cost,
  priced,
  going,
  label,
  canCustom,
  nameOf,
  userOf,
  onOpen,
  onSave,
  guestList,
  onGuests: _onGuests,
}: {
  item: ItineraryItem;
  cost?: ItemCost;
  priced?: PricedPlan;
  going: { userIds: string[]; guestIds: string[]; guests: number };
  /** Guests who can be picked for this plan (empty: none, or not available yet). */
  guestList: Guest[];
  onGuests: (ids: string[]) => void;
  label: string;
  /** Custom amounts allowed (paid group tools and budget-splits.sql). */
  canCustom: boolean;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onOpen: () => void;
  onSave: (split: Record<string, number> | null) => void;
}) {
  const theme = useTheme();
  const users = going.userIds.map(userOf).filter((u): u is User => !!u);
  // A guest reads "John S. (Mark's guest)": short name plus whose guest they are. Who's on a plan is
  // changed from the plan's Who's going, not here.
  const labelOf = (id: string) => {
    const g = guestList.find((x) => x.id === id);
    if (!g) return nameOf(id);
    const full = nameOf(id);
    const host = nameOf(g.host);
    if (!g.name) return full;
    const parts = full.trim().split(/\s+/);
    const short = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : full;
    return `${short} (${host === 'You' ? 'your' : `${host}’s`} guest)`;
  };
  const guestNames = going.guestIds.map(nameOf);
  const names = [label === 'Everyone' ? `Everyone: ${users.map((u) => shortName(u)).join(', ')}` : label, ...guestNames].filter(Boolean).join(', ');
  const faces = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <FaceStack users={users} guests={guestNames} />
    </View>
  );
  const everyone = [...going.userIds, ...going.guestIds];
  if (!cost || !priced) {
    return (
      <HoverHint label={names} style={styles.faces}>
        {faces}
      </HoverHint>
    );
  }
  const heads = priced.heads;
  return (
    <Popover trigger={faces} label={`${names}. See what each person owes on ${item.title}`} hint={`${names}. Tap to see what each owes.`}>
      {(close) => (
        <View>
          <View style={styles.menuHead}>
            <ThemedText type="small" style={{ fontWeight: '700' }} numberOfLines={1}>
              Who owes on {item.title}
            </ThemedText>
            <Pressable
              onPress={() => {
                close();
                onOpen();
              }}
              accessibilityRole="link">
              <ThemedText type="small" style={{ fontSize: 12, color: Accent, fontWeight: '600' }}>
                Change who&apos;s on this plan
              </ThemedText>
            </Pressable>
          </View>
          {canCustom ? (
            <SplitEditor
              key={everyone.join(',')}
              ids={everyone}
              total={priced.groupAmount}
              currency={cost.currency}
              value={cost.oweSplit}
              evenOf={() => priced.groupAmount / heads}
              extraLine={going.guestIds.length ? 'A guest’s part is paid back by the person they’re with.' : undefined}
              nameOf={labelOf}
              userOf={userOf}
              onSave={(split) => {
                onSave(split);
                close();
              }}
            />
          ) : (
            everyone.map((id) => (
              <View key={id} style={[styles.menuItem, { paddingVertical: Spacing.one + 2 }]}>
                {userOf(id) ? <Avatar user={userOf(id)!} size={24} /> : <GuestBadge name={nameOf(id)} size={24} />}
                <ThemedText type="small" style={{ flex: 1 }}>
                  {labelOf(id)}
                </ThemedText>
                <ThemedText type="small" style={styles.money}>
                  {formatMoney(priced.groupAmount / heads, cost.currency)}
                </ThemedText>
              </View>
            ))
          )}
          <Pressable onPress={close} accessibilityRole="button" style={styles.menuDone}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Done
            </ThemedText>
          </Pressable>
        </View>
      )}
    </Popover>
  );
}

/**
 * Who paid, as small round photos under "Paid by" (a dashed "?" circle when nobody has yet). Tapping opens
 * the people on the trip: each tap adds or takes off a person, so two people can share paying for something
 * everyone owes on. With more than one payer they split it evenly, or set what each paid.
 */
function PayerButton({
  cost,
  groupAmount,
  payers,
  several,
  title,
  nameOf,
  userOf,
  onPick,
  onSplit,
}: {
  cost: ItemCost;
  /** The whole plan's price in its own currency (an Each price times the people on it). */
  groupAmount: number;
  payers: string[];
  /** More than one payer and custom amounts allowed (budget-splits.sql has been run). */
  several: boolean;
  title: string;
  nameOf: (id: string) => string;
  userOf: (id: string) => User | undefined;
  onPick: (ids: string[]) => void;
  onSplit: (split: Record<string, number> | null) => void;
}) {
  const theme = useTheme();
  const paid = payersOf(cost);
  const users = paid.map(userOf).filter((u): u is User => !!u);
  const names = paid.map(nameOf);
  const custom = !!customSplit(cost.paidSplit);
  const label = !paid.length
    ? 'Who paid?'
    : paid.length === 1
      ? `Paid by ${names[0]}`
      : `Paid by ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}${custom ? ', different amounts' : ', split evenly'}`;
  const groupTotal = groupAmount;
  const row = (id: string | null, on: boolean, onPress: () => void, text: string) => {
    const u = id ? userOf(id) : undefined;
    return (
      <Pressable
        key={id ?? text}
        accessibilityRole={several && id ? 'checkbox' : 'menuitem'}
        accessibilityState={several && id ? { checked: on } : { selected: on }}
        onPress={onPress}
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
          {text}
        </ThemedText>
        {on ? <ThemedText style={{ color: Accent, fontWeight: '800' }}>✓</ThemedText> : null}
      </Pressable>
    );
  };
  const trigger = users.length ? (
    <FaceStack users={users} size={PAYER_SIZE - 6} max={2} />
  ) : (
    <View style={[styles.noPayer, { borderColor: theme.textSecondary }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13, fontWeight: '700' }}>
        ?
      </ThemedText>
    </View>
  );
  return (
    <Popover trigger={trigger} label={`${label}. Change who paid for ${title}`} hint={label}>
      {(close) => (
        <View>
          <View style={styles.menuHead}>
            <ThemedText type="small" style={{ fontWeight: '700' }} numberOfLines={1}>
              Who paid for {title}?
            </ThemedText>
            {several ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                Pick everyone who paid.
              </ThemedText>
            ) : null}
          </View>
          {payers.map((id) =>
            row(
              id,
              paid.includes(id),
              () => {
                if (!several) {
                  close();
                  if (paid[0] !== id || paid.length > 1) onPick([id]);
                  return;
                }
                onPick(paid.includes(id) ? paid.filter((p) => p !== id) : [...paid, id]);
              },
              nameOf(id),
            ),
          )}
          {row(
            null,
            !paid.length,
            () => {
              close();
              if (paid.length) onPick([]);
            },
            'Nobody yet',
          )}
          {several && paid.length > 1 ? (
            <View style={[styles.menuSplit, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="textSecondary" style={[styles.menuHead, { fontSize: 12, paddingBottom: Spacing.one }]}>
                How much each paid
              </ThemedText>
              <SplitEditor
                key={paid.join(',')}
                ids={paid}
                total={groupTotal}
                currency={cost.currency}
                value={cost.paidSplit}
                evenOf={() => groupTotal / paid.length}
                nameOf={nameOf}
                userOf={userOf}
                onSave={onSplit}
              />
            </View>
          ) : null}
          {several ? (
            <Pressable onPress={close} accessibilityRole="button" style={styles.menuDone}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Done
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      )}
    </Popover>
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
  hero: {
    borderRadius: 18,
    padding: Spacing.three,
    paddingHorizontal: Spacing.four,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.four,
  },
  heroMain: { flexGrow: 1, flexShrink: 1, flexBasis: 240, gap: 2 },
  heroRing: { alignItems: 'center', gap: Spacing.one, width: 120 },
  heroCats: { flexGrow: 1, flexBasis: 220, maxWidth: 340, gap: Spacing.two },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  total: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  catLabel: { width: 150 },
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
  },
  quietButton: { paddingVertical: 2, paddingHorizontal: 2 },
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
  guestDebts: { borderTopWidth: 1, paddingTop: Spacing.two, marginTop: Spacing.one, gap: Spacing.two },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
    paddingVertical: 2,
  },
  hostPick: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, maxWidth: 160 },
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
  backdropCenter: { justifyContent: 'center', alignItems: 'center' },
  expenseSheet: { maxHeight: '90%', paddingVertical: 0 },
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
  menuHead: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2 },
  menuDone: { alignItems: 'flex-end', paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  menuSplit: { borderTopWidth: 1, marginTop: Spacing.one, paddingTop: Spacing.one },
  splitInput: { width: 96, textAlign: 'right', paddingVertical: 4 },
  priceBoxPhone: { minHeight: 38, width: 112 },
  phoneItem: { paddingVertical: Spacing.three, borderBottomWidth: 1, gap: Spacing.one },
  phoneTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  phoneTitle: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  phoneTitleText: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 21, fontWeight: '600' },
  // Details line up under the title, past the 30px icon.
  phoneBody: { paddingLeft: 38, gap: Spacing.two },
  phoneSplit: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.two },
  phoneControl: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  phoneLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  guestName: { width: 150, paddingVertical: 4 },
  guestWith: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  removeGuest: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  guestBadge: { alignItems: 'center', justifyContent: 'center' },
  guestPicks: { borderBottomWidth: 1, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, marginBottom: Spacing.one, gap: Spacing.one },
  colHeadHint: { textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  toolbarPhone: { flexGrow: 0, marginTop: Spacing.one, marginBottom: Spacing.one },
  toolbarPhoneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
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
