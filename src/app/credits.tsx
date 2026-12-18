import { Link, router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Faq, Tag, tint } from '@/components/pricing-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { draftCredits, minAskCredits, useAiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { useTravelCredits, useWaitingWelcomeCredits } from '@/lib/billing';
import { creditUses, draftsLabel, packBonus } from '@/lib/credit-uses';
import { usePageMeta } from '@/lib/page-meta';
import { creditLabel, myCreditHistory, type CreditEntry } from '@/lib/payments';
import { planById } from '@/lib/plans';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * Top up Travel credits: your balance, then the packs front and centre, a custom amount and a short
 * reminder of what credits buy. The ✨ AI pill in the top nav and every "Top up credits" link come here.
 * The full explainer is /credits/about; your plan is /account/billing. No checkout yet, so buying says
 * "Coming soon" (packs come from Admin → AI).
 */
export default function CreditsScreen() {
  usePageMeta({ title: 'Top up Travel credits', description: 'Travel credits run the AI trip planner, the trip assistant and more. Top up with a pack on any plan. Packs never expire.' });
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const ai = useAiSettings();
  const c = useTravelCredits(user?.plan);
  const waiting = useWaitingWelcomeCredits(!!user);
  const perDraft = draftCredits(ai);
  const perAsk = minAskCredits(ai);
  const wide = useWindowDimensions().width >= 820;
  const monthly = user ? (ai.monthly[user.plan] ?? 0) : 0;
  const uses = creditUses(ai);

  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ gap: 2, flexShrink: 1 }}>
          <ThemedText type="subtitle">✨ Travel credits</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            For the AI planner, the trip assistant, booking emails and extra flight searches. On every plan.
          </ThemedText>
        </View>
        <View style={styles.headLinks}>
          <QuietLink href="/credits/about" label="How credits work" />
          {user ? <QuietLink href="/settings/account" label="Plan & billing" /> : null}
        </View>
      </View>

      {/* Balance */}
      <View style={[styles.balance, { backgroundColor: tint('0D'), borderColor: tint('40') }]}>
        {!authReady ? null : !user ? (
          <View style={{ gap: Spacing.two, flex: 1 }}>
            <ThemedText type="smallBold" style={{ fontSize: 18 }}>
              Sign in to see your balance
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Every new account starts with {formatCredits(ai.trial)} credits to try the AI, about {draftsLabel(Math.floor(ai.trial / perDraft), 'whole trip draft')}.
            </ThemedText>
            <View style={{ flexDirection: 'row' }}>
              <Button label="Sign in or create an account" onPress={() => router.push('/sign-in?next=/credits' as never)} />
            </View>
          </View>
        ) : (
          <>
            <View style={{ gap: 2, minWidth: 180 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Your balance
              </ThemedText>
              <ThemedText style={styles.big}>{c ? formatCredits(Math.max(0, c.total)) : c === null ? '—' : '…'}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {c ? `about ${draftsLabel(Math.floor(Math.max(0, c.total) / perDraft))} or ${draftsLabel(Math.floor(Math.max(0, c.total) / perAsk), 'question')}` : c === null ? 'We couldn’t read it just now' : 'Loading…'}
              </ThemedText>
            </View>
            <View style={[styles.balanceSide, wide && { borderLeftWidth: 1, borderColor: tint('33'), paddingLeft: Spacing.four }]}>
              {c ? (
                <>
                  <Line label="Your plan, this month" value={formatCredits(Math.max(0, c.monthlyLeft - c.rollover))} />
                  {c.rollover > 0 ? <Line label="Rolled over, ends this month" value={formatCredits(c.rollover)} /> : null}
                  <Line label="Packs and welcome credits" value={formatCredits(Math.max(0, c.extra))} />
                  {waiting ? <Line label="Welcome credits waiting" value={formatCredits(waiting.pending)} /> : null}
                </>
              ) : null}
              {waiting ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {!waiting.confirmed
                    ? 'Your welcome credits unlock once you confirm your email: open the link we sent when you signed up.'
                    : waiting.held
                      ? 'Your welcome credits unlock once your account is a week old and you’ve started a trip or a list.'
                      : 'Your welcome credits unlock the next time you open the app.'}
                </ThemedText>
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                {monthly
                  ? `${planById(user.plan).name} adds ${formatCredits(monthly)} credits on the 1st. Top up any time to keep going in between.`
                  : 'Free has welcome credits to try. Top up with a pack, or get credits every month with a paid plan.'}
              </ThemedText>
            </View>
          </>
        )}
      </View>

      {/* Packs */}
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" style={{ fontSize: 20 }}>
          Top up
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          One payment, no subscription. Credits from packs never expire.
        </ThemedText>
      </View>
      <View style={styles.packs}>
        {ai.packs.map((p, i) => {
          const best = i === ai.packs.length - 1 && ai.packs.length > 1;
          const bonus = packBonus(ai, i);
          return (
            <View
              key={p.price}
              style={[
                styles.pack,
                !wide && styles.packPhone,
                { borderColor: theme.backgroundSelected, backgroundColor: theme.background },
                best && { borderColor: Accent, borderWidth: 2, padding: (wide ? Spacing.four : Spacing.three) - 1, backgroundColor: tint('0A') },
              ]}>
              <View style={styles.packTop}>
                <ThemedText style={[styles.price, !wide && { fontSize: 28, lineHeight: 34 }]}>${p.price}</ThemedText>
                {best ? <Tag label="Best value" solid /> : bonus > 0 ? <Tag label={`+${bonus}% credits`} /> : null}
              </View>
              <ThemedText type="smallBold" style={{ fontSize: wide ? 17 : 15 }}>
                {formatCredits(p.credits)} credits
              </ThemedText>
              <View style={{ gap: 2 }}>
                <ThemedText type="small" themeColor="textSecondary">
                  About {draftsLabel(Math.floor(p.credits / perDraft))}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  or {formatCredits(Math.floor(p.credits / perAsk))} questions
                </ThemedText>
                {best && bonus > 0 && wide ? (
                  <ThemedText type="small" style={{ color: Accent }}>
                    {bonus}% more credits per dollar
                  </ThemedText>
                ) : null}
              </View>
              <View style={[styles.soon, { backgroundColor: best ? Accent : theme.backgroundSelected, opacity: best ? 0.55 : 0.8 }]}>
                <ThemedText type="smallBold" style={best ? { color: '#fff' } : undefined}>
                  Coming soon
                </ThemedText>
              </View>
            </View>
          );
        })}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: Spacing.two }}>
        Payments aren&apos;t connected yet, so packs can&apos;t be bought today. Everything else here is live.
      </ThemedText>

      <View style={[styles.columns, !wide && { flexDirection: 'column' }]}>
        <View style={wide ? styles.colSmall : styles.full}>
          <CustomAmount rate={ai.custom.creditsPerDollar} min={ai.custom.minDollars} perDraft={perDraft} />
        </View>
        <View style={wide ? styles.colBig : styles.full}>
          <Card title="What credits pay for">
            {uses.map((u) => (
              <View key={u.title} style={styles.useRow}>
                <ThemedText style={{ fontSize: 18, lineHeight: 22, width: 26 }}>{u.icon}</ThemedText>
                <ThemedText type="small" style={{ flex: 1 }}>
                  {u.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'right' }}>
                  {u.credits}
                </ThemedText>
              </View>
            ))}
            <QuietLink href="/credits/about" label="How Travel credits work →" bold />
          </Card>
        </View>
      </View>

      {user ? <CreditHistory /> : null}

      <View style={{ marginTop: Spacing.five, gap: 0, maxWidth: 820 }}>
        <ThemedText type="smallBold" style={{ fontSize: 20, marginBottom: Spacing.two }}>
          Questions
        </ThemedText>
        <Faq q="Do credits expire?" a="Credits from packs never expire. Your plan's monthly credits roll over for one month, and they're always used first, so pack credits last." />
        <Faq q="Can I top up on the Free plan?" a="Yes. Packs work on every plan, and every AI feature works on every plan as long as you have credits." />
        <Faq q="What happens if I run out?" a="Nothing breaks. AI features wait until you top up or your plan's credits arrive on the 1st. Flight searches show recent prices, and you can type flights in yourself." />
      </View>
    </Screen>
  );
}

/** What added and used your credits, newest first, 25 at a time. Plan refills on the 1st aren't logged one by one. */
function CreditHistory() {
  const theme = useTheme();
  const [rows, setRows] = useState<CreditEntry[] | null | undefined>(undefined);
  const [more, setMore] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    myCreditHistory()
      .then((r) => {
        if (!live) return;
        setRows(r);
        setMore(!!r && r.length >= 25);
      })
      .catch(() => live && setRows(null));
    return () => {
      live = false;
    };
  }, []);
  const loadMore = async () => {
    if (!rows?.length) return;
    setBusy(true);
    const next = await myCreditHistory(rows[rows.length - 1].created_at).catch(() => null);
    setBusy(false);
    if (!next) return;
    setRows([...rows, ...next]);
    setMore(next.length >= 25);
  };
  return (
    <View style={{ marginTop: Spacing.five }}>
      <Card title="Credits history">
        {rows === undefined ? (
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        ) : rows === null ? (
          <ThemedText type="small" themeColor="textSecondary">
            We couldn&apos;t load your history just now.
          </ThemedText>
        ) : !rows.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nothing yet. Credits you add and use will show here.
          </ThemedText>
        ) : (
          <View>
            {rows.map((r, i) => (
              <View key={r.id} style={[styles.histRow, i > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
                <ThemedText type="small" themeColor="textSecondary" style={{ width: 96 }}>
                  {new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </ThemedText>
                <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                  {creditLabel(r)}
                </ThemedText>
                <ThemedText type="smallBold" style={r.delta > 0 ? { color: Accent } : undefined}>
                  {r.delta > 0 ? '+' : '−'}
                  {formatCredits(Math.abs(r.delta))}
                </ThemedText>
              </View>
            ))}
            {more ? <Button label={busy ? 'Loading…' : 'Show more'} variant="tertiary" onPress={loadMore} disabled={busy} /> : null}
          </View>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Your plan&apos;s monthly credits are added on the 1st and aren&apos;t listed one by one. Receipts for packs are in{' '}
          <ThemedText type="small" style={{ color: Accent }} onPress={() => router.push('/settings/account')}>
            Plan & billing
          </ThemedText>
          .
        </ThemedText>
      </Card>
    </View>
  );
}

/** Pick your own amount: dollars in, credits out. */
function CustomAmount({ rate, min, perDraft }: { rate: number; min: number; perDraft: number }) {
  const theme = useTheme();
  const [dollars, setDollars] = useState(String(Math.max(min, 15)));
  const n = Math.floor(Number(dollars.replace(/[^0-9.]/g, '')) || 0);
  const ok = n >= min && n <= 500;
  const credits = n * rate;
  return (
    <Card title="Or choose an amount">
      <View style={styles.amountRow}>
        <View style={[styles.amountBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText style={{ fontSize: 22, fontWeight: '700' }}>$</ThemedText>
          <TextInput
            value={dollars}
            onChangeText={(t) => setDollars(t.replace(/[^0-9]/g, '').slice(0, 3))}
            inputMode="numeric"
            keyboardType="number-pad"
            accessibilityLabel="Amount in dollars"
            style={[styles.amountInput, { color: theme.text }]}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            {ok ? `${formatCredits(credits)} credits` : n < min ? `From $${min}` : 'Up to $500'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {ok ? `About ${draftsLabel(Math.floor(credits / perDraft))}` : `${formatCredits(rate)} credits for every $1`}
          </ThemedText>
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatCredits(rate)} credits for every $1, from ${min}. On the website only.
      </ThemedText>
      <View style={[styles.soon, { backgroundColor: theme.backgroundSelected, opacity: 0.8 }]}>
        <ThemedText type="smallBold">Coming soon</ThemedText>
      </View>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

function QuietLink({ href, label, bold }: { href: string; label: string; bold?: boolean }) {
  return (
    <Link href={href as never} asChild>
      <Pressable hitSlop={6} accessibilityRole="link">
        <ThemedText type={bold ? 'smallBold' : 'small'} style={{ color: Accent }}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: Spacing.two },
  headLinks: { flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap' },
  balance: { marginTop: Spacing.four, borderWidth: 1, borderRadius: 20, padding: Spacing.four, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'center' },
  balanceSide: { flex: 1, minWidth: 240, gap: Spacing.one },
  big: { fontSize: 48, lineHeight: 54, fontWeight: '700', letterSpacing: -1 },
  sectionHead: { marginTop: Spacing.five, gap: 2, marginBottom: Spacing.three },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  pack: { flexGrow: 1, flexBasis: 200, borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.two },
  packPhone: { flexBasis: 140, padding: Spacing.three, borderRadius: 16 },
  packTop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.one },
  price: { fontSize: 36, lineHeight: 42, fontWeight: '700', letterSpacing: -1 },
  soon: { marginTop: Spacing.one, borderRadius: Radius.button, paddingVertical: 11, alignItems: 'center' },
  columns: { flexDirection: 'row', gap: Spacing.four, marginTop: Spacing.five, alignItems: 'flex-start' },
  colSmall: { flex: 1 },
  colBig: { flex: 1.4 },
  full: { alignSelf: 'stretch' },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 9 },
  useRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  amountBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, width: 120 },
  amountInput: { flex: 1, fontSize: 22, fontWeight: '700', paddingVertical: 10, paddingLeft: 4, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
});
