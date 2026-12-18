import { Link, Redirect, router } from 'expo-router';
import { useProVisible } from '@/lib/site-settings';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { SignInCard, YourDataCard } from '@/components/account-basics';
import { SenderEmails } from '@/components/email-import';
import { PayHandlesEditor } from '@/components/pay-links';
import { Check, Tag, tint } from '@/components/pricing-ui';
import { SettingsShell } from '@/components/settings-shell';
import { ThemedText } from '@/components/themed-text';
import { Button, Row } from '@/components/ui';
import { Accent, Danger, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { usePayHandles } from '@/lib/pay-links';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { canSwitchPlanInApp, loadMyTrips, mode, setPlan, signOut } from '@/lib/api';
import { myMonthUsage, tripFill, useTravelCredits, type TripFill } from '@/lib/billing';
import { draftsLabel } from '@/lib/credit-uses';
import { formatMoney, myPayments, PAYMENT_STATUS, type Payment } from '@/lib/payments';
import { BUSINESS_PRICE_LABEL, useMyBusinesses } from '@/lib/business';
import { formatMb, MONTHLY_ALLOWANCE, PEOPLE_CAP, planById, PLANS, STORAGE_MB, USE_CREDITS, type MeteredUse } from '@/lib/plans';
import { resetDemo, selectAuthReady, selectCurrentUser, selectMyTrips, useStore } from '@/lib/store';
import type { PlanId, Trip, User } from '@/lib/types';

/**
 * Settings → Account (was /settings/account): how you sign in and sign out, the emails you forward bookings from,
 * and Plan & billing: the place to look after the plan you're on, without the sales page.
 * Your plan and what it includes, your Travel credits (packs live on /credits), this month's free uses, how full your trips are,
 * and (later) payments. /pricing stays the full page that explains and sells every plan.
 * Only limits the code enforces show here (same rule as /pricing).
 */
export default function AccountSettingsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Billing user={user} />;
}

function Billing({ user }: { user: User }) {
  const proOn = useProVisible();
  const plan = planById(user.plan);
  const trips = useStore(selectMyTrips);
  useLoad(() => loadMyTrips(), user.id);
  const owned = useMemo(() => trips.filter((t) => t.ownerId === user.id), [trips, user.id]);
  // Phones: one column, the side cards under the main ones.
  const narrow = useWindowDimensions().width < 820;


  return (
    <SettingsShell tab="account" intro="How you sign in, your plan and Travel credits, what you've used this month, and your data.">
      <View style={styles.signedIn}>
        <Row style={{ alignItems: 'center', flexWrap: 'wrap', flexShrink: 1 }}>
          <Link href="/pricing">
            <ThemedText type="small" style={{ color: Accent }}>
              See all plans and prices
            </ThemedText>
          </Link>
          <Button
            label="Sign out"
            variant="secondary"
            size="sm"
            onPress={async () => {
              await signOut();
              router.replace('/');
            }}
          />
          {mode === 'demo' ? (
            <Button
              label="Reset demo data"
              variant="danger"
              size="sm"
              onPress={() => {
                resetDemo();
                router.replace('/');
              }}
            />
          ) : null}
        </Row>
      </View>

      <View style={[styles.columns, narrow && styles.stack]}>
        <View style={narrow ? styles.full : styles.main}>
          <PlanSection user={user} />
          <CreditsSection user={user} />
          <AllowanceSection plan={user.plan} />
          <YourDataCard user={user} />
          <ThemedText type="small" themeColor="textSecondary">
            How we use your data: <Link href="/legal/privacy" style={{ color: Accent }}>Privacy policy</Link> ·{' '}
            <Link href="/legal/terms" style={{ color: Accent }}>Terms</Link> · <Link href="/legal" style={{ color: Accent }}>All legal pages</Link>
          </ThemedText>
        </View>
        <View style={narrow ? styles.full : styles.side}>
          <SignInCard user={user} />
          <PayLinksSection userId={user.id} />
          <LimitsSection plan={user.plan} ownedCount={owned.length} owned={owned} />
          <HistorySection />
          <PaymentsSection free={plan.pricePerYear === 0} />
          <Section title="Emails you forward bookings from">
            <SenderEmails user={user} />
          </Section>
          <BusinessSection userId={user.id} />
          {proOn && user.plan !== 'planner' ? (
            <Section title="Plan trips for clients?">
              <ThemedText type="small" themeColor="textSecondary">
                The Professional plan adds client links, your branding and a planner profile, ${planById('planner').pricePerYear} a year.
              </ThemedText>
              <TextLink label="See the Professional plan" href="/pro" />
            </Section>
          ) : null}
        </View>
      </View>
    </SettingsShell>
  );
}

/** Venmo / PayPal / Wise usernames: shown in Settle up on trips so friends can pay you in one tap. */
function PayLinksSection({ userId }: { userId: string }) {
  const pay = usePayHandles([userId], true);
  const [error, setError] = useState<string | null>(null);
  return (
    <Section title="Payment links">
      <ThemedText type="small" themeColor="textSecondary">
        Shown in Settle up on your trips, so friends who owe you can pay in one tap. Only people you share a trip with can see them.
      </ThemedText>
      {pay.missing ? (
        <ThemedText type="small" themeColor="textSecondary">
          Payment links need a database update first: run group-trip-tools.sql.
        </ThemedText>
      ) : (
        <PayHandlesEditor startOpen mine={pay.handles[userId]} onSave={(next) => pay.save(userId, next)} onError={setError} />
      )}
      {error ? (
        <ThemedText type="small" style={{ color: Danger }}>
          {error}
        </ThemedText>
      ) : null}
    </Section>
  );
}

/** The plan you're on, what it includes, and a short list to switch. */
function PlanSection({ user }: { user: User }) {
  const theme = useTheme();
  const plan = planById(user.plan);
  const ai = useAiSettings();
  const free = plan.pricePerYear === 0;
  const included = plan.features.filter((f) => !f.startsWith('Soon:'));
  const soon = plan.features.filter((f) => f.startsWith('Soon:')).map((f) => f.replace(/^Soon:\s*/, ''));
  const credits = free ? `${formatCredits(ai.trial)} Travel credits to try` : `${formatCredits(ai.monthly[plan.id])} Travel credits a month`;
  const [switching, setSwitching] = useState(false);
  const others = PLANS.filter((p) => p.id !== plan.id && (p.id !== 'planner' || user.plan === 'planner'));

  return (
    <Section title="Your plan">
      <View style={[styles.planBox, { borderColor: Accent, backgroundColor: tint('0A') }]}>
        <View style={styles.planTop}>
          <View style={{ gap: 2, flexShrink: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ fontSize: 22, lineHeight: 28 }}>
                {plan.name}
              </ThemedText>
              <Tag label="Current" solid />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {plan.audience}
            </ThemedText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <ThemedText type="smallBold" style={{ fontSize: 22, lineHeight: 28 }}>
              ${plan.pricePerYear}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {free ? 'forever' : 'a year'}
            </ThemedText>
          </View>
        </View>
        <View style={styles.features}>
          {[...included, credits].map((f) => (
            <View key={f} style={styles.feature}>
              <Check text={f} strong={f.startsWith('Everything in')} />
            </View>
          ))}
          {soon.map((f) => (
            <View key={f} style={[styles.feature, styles.checkRow]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ width: 18, textAlign: 'center' }}>
                ○
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                Soon: {f}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.rowWrap}>
        <Button label={switching ? 'Hide plans' : 'Change plan'} variant="secondary" onPress={() => setSwitching(!switching)} />
        <TextLink label="Compare every plan" href="/pricing" />
      </View>

      {switching ? (
        <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>
          {others.map((p, i) => {
            const up = p.pricePerYear > plan.pricePerYear;
            return (
              <View key={p.id} style={[styles.listRow, i > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="smallBold">
                    {p.name} · ${p.pricePerYear}
                    {p.pricePerYear ? ' a year' : ''}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {p.audience}
                  </ThemedText>
                </View>
                {canSwitchPlanInApp ? (
                  <Button size="sm" label={up ? 'Upgrade' : 'Switch'} variant={up ? 'primary' : 'secondary'} onPress={() => setPlan(p.id)} />
                ) : (
                  <ThemedText type="small" themeColor="textSecondary">
                    Coming soon
                  </ThemedText>
                )}
              </View>
            );
          })}
          <View style={[styles.note, { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {canSwitchPlanInApp
                ? 'Payments are not connected yet, so switching here just changes the demo.'
                : 'Payments are not connected yet, so plans can’t be bought here. When they are: an upgrade starts straight away and you only pay the difference for the rest of your year, and a downgrade starts when your year renews.'}
            </ThemedText>
          </View>
        </View>
      ) : null}
    </Section>
  );
}

/** Travel credits in short: the balance and where it comes from. Packs and the full story live on /credits. */
function CreditsSection({ user }: { user: User }) {
  const ai = useAiSettings();
  const c = useTravelCredits(user.plan);
  const perDraft = draftCredits(ai);
  const monthly = ai.monthly[user.plan] ?? 0;

  return (
    <Section title="✨ Travel credits">
      {c === undefined ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading your balance…
        </ThemedText>
      ) : c === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          We couldn&apos;t read your balance just now. Try again in a minute.
        </ThemedText>
      ) : (
        <View style={styles.balanceRow}>
          <View style={{ gap: 2, minWidth: 160 }}>
            <ThemedText style={styles.big}>{formatCredits(Math.max(0, c.total))}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              credits left · about {draftsLabel(Math.floor(Math.max(0, c.total) / perDraft))}
            </ThemedText>
          </View>
          <View style={{ flex: 1, gap: Spacing.one, minWidth: 220 }}>
            <Line label="Your plan, this month" value={formatCredits(Math.max(0, c.monthlyLeft - c.rollover))} />
            {c.rollover > 0 ? <Line label="Rolled over, ends this month" value={formatCredits(c.rollover)} /> : null}
            <Line label="Packs and welcome credits" value={formatCredits(Math.max(0, c.extra))} />
          </View>
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {monthly
          ? `Your plan adds ${formatCredits(monthly)} credits on the 1st of every month. Credits from packs never expire.`
          : 'Free comes with welcome credits to try the AI. Anyone can top up with a pack, and packs never expire.'}
      </ThemedText>
      <View style={styles.rowWrap}>
        <Button label="Top up credits" onPress={() => router.push('/credits')} />
        <TextLink label="How credits work" href="/credits/about" />
      </View>
    </Section>
  );
}

const USE_LABEL: Record<MeteredUse, { title: string; after: string }> = {
  flight_search: { title: 'Live flight searches', after: 'Results someone searched in the last few hours are free and don’t count.' },
  flight_lookup: { title: 'Flight number lookups', after: 'Type a flight number and date and the times fill in.' },
  flight_watch: { title: 'Flights with live updates', after: 'Gate, delay and landing alerts on travel day. Check-in and leave-now reminders are always free.' },
  voice: { title: 'Voice questions', after: 'Tap the mic in any AI box and your words are written out for you.' },
};

/** This month's free uses of things that cost us per call. */
function AllowanceSection({ plan }: { plan: PlanId }) {
  const [used, setUsed] = useState<Record<MeteredUse, number> | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    myMonthUsage()
      .then((u) => live && setUsed(u))
      .catch(() => live && setUsed(null));
    return () => {
      live = false;
    };
  }, []);
  const resets = useMemo(() => {
    const now = new Date();
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return next.toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' });
  }, []);

  return (
    <Section title="Free this month" aside={`Resets ${resets}`}>
      {(['flight_search', 'flight_lookup', 'flight_watch', 'voice'] as MeteredUse[]).map((k) => {
        const cap = MONTHLY_ALLOWANCE[k][plan];
        const n = used ? Math.min(used[k], cap) : null;
        return (
          <View key={k} style={{ gap: Spacing.one }}>
            <Meter label={USE_LABEL[k].title} used={n} cap={cap} />
            <ThemedText type="small" themeColor="textSecondary">
              {USE_LABEL[k].after} After your {cap.toLocaleString()} free, each one uses {USE_CREDITS[k]} Travel credits.
            </ThemedText>
          </View>
        );
      })}
      {used === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          We couldn&apos;t read this month&apos;s use just now.
        </ThemedText>
      ) : null}
    </Section>
  );
}

/** Trips against the cap, plus people and file space on the trips still ahead. */
function LimitsSection({ plan, ownedCount, owned }: { plan: PlanId; ownedCount: number; owned: Trip[] }) {
  const theme = useTheme();
  const cap = planById(plan).tripLimit;
  const peopleCap = PEOPLE_CAP[plan];
  const [fill, setFill] = useState<TripFill[] | null>(null);
  const key = owned.map((t) => t.id).join(',');
  useEffect(() => {
    let live = true;
    tripFill(owned)
      .then((f) => live && setFill(f))
      .catch(() => live && setFill([]));
    return () => {
      live = false;
    };
    // `key` says when the list of trips changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const storageCap = STORAGE_MB[plan] * 1024 * 1024;

  return (
    <Section title="Your limits">
      <Meter label="Trips you own" used={ownedCount} cap={cap} hint="Trips you were invited to and archived trips never count." />
      <View style={{ gap: Spacing.one }}>
        <Line label="People on a trip" value={peopleCap === null ? 'No limit' : peopleCap === 1 ? 'Just you' : `Up to ${peopleCap}`} />
        <Line label="File space per trip" value={formatMb(STORAGE_MB[plan])} />
      </View>
      {fill && fill.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Trips coming up</ThemedText>
          {fill.map((f) => {
            const full = (f.peopleCap !== null && f.people >= f.peopleCap) || (f.bytes !== null && f.bytes >= storageCap);
            return (
              <Pressable
                key={f.trip.id}
                onPress={() => router.push(`/trips/${f.trip.id}` as never)}
                accessibilityRole="link"
                style={[styles.tripRow, { borderColor: theme.backgroundElement }]}>
                <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                  {f.trip.title}
                </ThemedText>
                <ThemedText type="small" themeColor={full ? undefined : 'textSecondary'} style={full ? { color: Danger } : undefined}>
                  {f.peopleCap === null ? `${f.people} ${f.people === 1 ? 'person' : 'people'}` : `${f.people}/${f.peopleCap} people`}
                  {f.bytes !== null ? ` · ${formatMb(f.bytes / 1024 / 1024)} of ${formatMb(STORAGE_MB[plan])}` : ''}
                </ThemedText>
              </Pressable>
            );
          })}
          <ThemedText type="small" themeColor="textSecondary">
            People per trip follow the best plan among the trip&apos;s planners. Trips already over a limit keep everyone and every file.
          </ThemedText>
        </View>
      ) : null}
    </Section>
  );
}

/** Payment method, invoices and cancelling: not built until payments are connected. */
function PaymentsSection({ free }: { free: boolean }) {
  return (
    <Section title="Payment method">
      <Line label="Card on file" value="Coming soon" />
      <Line label={free ? 'Renewal' : 'Renewal or cancel'} value="Coming soon" />
      <ThemedText type="small" themeColor="textSecondary">
        Payments aren&apos;t connected yet, so nothing is charged. When they are, you&apos;ll update your card and cancel here.
      </ThemedText>
    </Section>
  );
}

/** "Dec 3", or "Dec 3, 2025" for another year. */
const shortDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
};

/** Every payment: plans, credit packs and business listings, each with a receipt. */
function HistorySection() {
  const theme = useTheme();
  // Phones: the whole row opens the receipt, so a small arrow replaces the word and the description gets the room.
  const phone = useWindowDimensions().width < 500;
  const [rows, setRows] = useState<Payment[] | null | undefined>(undefined);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let live = true;
    myPayments()
      .then((r) => live && setRows(r))
      .catch(() => live && setRows(null));
    return () => {
      live = false;
    };
  }, []);
  const shown = rows ? (all ? rows : rows.slice(0, 6)) : [];
  return (
    <Section title="Billing history" aside={rows?.length ? `${rows.length} payment${rows.length === 1 ? '' : 's'}` : undefined}>
      {rows === undefined ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : rows === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          We couldn&apos;t load your payments just now.
        </ThemedText>
      ) : !rows.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No payments yet. Plans, credit packs and business listings you buy will show here, each with a receipt you can print or save as a PDF.
        </ThemedText>
      ) : (
        <View>
          {shown.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => router.push(`/account/receipt/${p.id}` as never)}
              accessibilityRole="link"
              accessibilityLabel={`Receipt for ${p.description}`}
              style={({ pressed }) => [styles.payRow, i > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }, pressed && { opacity: 0.7 }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ minWidth: 52 }}>
                {shortDate(p.created_at)}
              </ThemedText>
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <ThemedText type="small" numberOfLines={2}>
                  {p.description}
                </ThemedText>
                <View style={{ flexDirection: 'row', gap: Spacing.one, flexWrap: 'wrap' }}>
                  {p.status !== 'paid' ? <Tag label={PAYMENT_STATUS[p.status]} /> : null}
                  {p.provider === 'test' ? <Tag label="Test" /> : null}
                </View>
              </View>
              <ThemedText type="smallBold">{formatMoney(p.amount_cents, p.currency)}</ThemedText>
              <ThemedText type="small" style={{ color: Accent }}>
                {phone ? '›' : 'Receipt'}
              </ThemedText>
            </Pressable>
          ))}
          {rows.length > 6 ? <Button label={all ? 'Show fewer' : `Show all ${rows.length}`} variant="tertiary" onPress={() => setAll(!all)} /> : null}
        </View>
      )}
    </Section>
  );
}

/** Business owners: each listing and its plan. Nobody else sees this. */
function BusinessSection({ userId }: { userId: string }) {
  const biz = useMyBusinesses(userId).data;
  if (!biz || (!biz.businesses.length && !biz.claims.length)) return null;
  return (
    <Section title="Your business listings">
      {biz.businesses.map((b) => (
        <Line
          key={b.id}
          label={b.name}
          value={b.paid ? (b.paid_until ? `Business plan · until ${new Date(b.paid_until).toLocaleDateString()}` : 'Business plan') : 'Free listing'}
        />
      ))}
      {biz.claims.length ? <Line label="Claims waiting for review" value={String(biz.claims.length)} /> : null}
      <ThemedText type="small" themeColor="textSecondary">
        The Business plan is {BUSINESS_PRICE_LABEL} per listing, billed apart from your own plan.
      </ThemedText>
      <TextLink label="Open your business dashboard" href="/business/dashboard" />
    </Section>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        {aside ? (
          <ThemedText type="small" themeColor="textSecondary">
            {aside}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function Line({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View style={styles.line}>
      <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold">
        {value}
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {' '}
            · {hint}
          </ThemedText>
        ) : null}
      </ThemedText>
    </View>
  );
}

/** "12 of 50" with a thin bar. cap null = no limit. used null = still loading. */
function Meter({ label, used, cap, hint }: { label: string; used: number | null; cap: number | null; hint?: string }) {
  const theme = useTheme();
  const pct = cap && used !== null ? Math.min(1, used / cap) : 0;
  const full = cap !== null && used !== null && used >= cap;
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.line}>
        <ThemedText type="small" style={{ flex: 1 }}>
          {label}
        </ThemedText>
        <ThemedText type="smallBold" style={full ? { color: Danger } : undefined}>
          {used === null ? '…' : used.toLocaleString()}
          <ThemedText type="small" themeColor="textSecondary">
            {cap === null ? ' · no limit' : ` of ${cap.toLocaleString()}`}
          </ThemedText>
        </ThemedText>
      </View>
      {cap !== null ? (
        <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.barFill, { width: `${Math.max(pct * 100, used ? 2 : 0)}%`, backgroundColor: full ? Danger : Accent }]} />
        </View>
      ) : null}
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

function TextLink({ label, href }: { label: string; href: string }) {
  return (
    <Link href={href as never} asChild>
      <Pressable hitSlop={6} accessibilityRole="link">
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {label} →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  signedIn: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: Spacing.two },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: Spacing.two },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start', marginTop: Spacing.three },
  main: { flexGrow: 2, flexShrink: 1, flexBasis: 480, gap: Spacing.four, minWidth: 280 },
  side: { flexGrow: 1, flexBasis: 300, gap: Spacing.four, minWidth: 260 },
  stack: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch' },
  full: { gap: Spacing.four, alignSelf: 'stretch' },
  section: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  planBox: { borderWidth: 2, borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  planTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
  features: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.two, columnGap: Spacing.three },
  feature: { flexBasis: 240, flexGrow: 1 },
  checkRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  list: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: 12 },
  note: { paddingHorizontal: Spacing.three, paddingVertical: 12 },
  balanceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'center' },
  big: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -1 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 10 },
  tripRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two, borderTopWidth: 1 },
});
