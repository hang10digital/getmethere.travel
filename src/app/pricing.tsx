import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { canSwitchPlanInApp, setPlan } from '@/lib/api';
import { COMPARE, PLANS, type CompareValue, type Plan } from '@/lib/plans';
import { selectCurrentUser, useStore } from '@/lib/store';
import type { PlanId } from '@/lib/types';

/** Accent at low opacity: a soft tint that works in light and dark mode. */
const tint = (alpha: string) => `${Accent}${alpha}`;
/** The plan we point most people to. */
const RECOMMENDED: PlanId = 'traveller';

export default function PricingScreen() {
  const user = useStore(selectCurrentUser);
  const ai = useAiSettings();
  const perDraft = draftCredits(ai);
  const drafts = (n: number) => Math.floor(n / perDraft);
  const wide = useWindowDimensions().width >= 720;

  // The AI line on each plan comes from the admin's AI settings.
  const aiLine = (id: PlanId) => {
    if (id === 'free') return `${formatCredits(ai.trial)} AI credits to try`;
    return `${formatCredits(ai.monthly[id])} AI credits a month`;
  };

  return (
    <Screen>
      <View style={[styles.hero, wide && { paddingTop: Spacing.five }]}>
        <View style={[styles.eyebrow, { backgroundColor: tint('1A') }]}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Plans and pricing
          </ThemedText>
        </View>
        <ThemedText type="title" style={[styles.heroTitle, !wide && { fontSize: 34, lineHeight: 40 }]}>
          Plan every trip for free.
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.heroLead}>
          Itineraries, budgets, tickets and search are free for everyone. Upgrade to invite friends, forward booking
          emails, use points tools and get AI credits every month.
        </ThemedText>
      </View>

      <View style={styles.highlights}>
        <Highlight icon="✉️" title="Forward your bookings" text="Send flight, hotel and ticket emails to your trip. We read them and line them up for you to add." paid />
        <Highlight icon="✨" title="AI trip planner" text="Describe a trip and get a full day-by-day draft, then change it by chat." />
        <Highlight icon="👥" title="Plan together" text="Invite friends as planners, contributors or viewers. One paid planner covers the whole group." paid />
      </View>

      <View style={styles.cards}>
        {PLANS.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            lines={[...p.features.filter((f) => !f.startsWith('Soon:')), aiLine(p.id)]}
            soon={p.features.filter((f) => f.startsWith('Soon:')).map((f) => f.replace(/^Soon:\s*/, ''))}
            current={user?.plan === p.id}
            signedIn={!!user}
            recommended={p.id === RECOMMENDED}
          />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {canSwitchPlanInApp
          ? 'Payments are not connected yet, so choosing a plan here just switches it in the demo.'
          : 'Paid plans open soon. Everything on Free works today.'}
      </ThemedText>

      <CompareTable aiCell={(id) => (id === 'free' ? `${formatCredits(ai.trial)} to try` : `${formatCredits(ai.monthly[id])} / mo`)} />

      <View style={styles.section}>
        <SectionHead
          title="✨ AI credit packs"
          lead={`The AI planner and assistant run on credits. A full trip draft uses about ${formatCredits(perDraft)}, and a question to the assistant far fewer. Anyone can add a pack, on any plan.`}
        />
        <View style={styles.packs}>
          {ai.packs.map((t, i) => {
            const best = i === ai.packs.length - 1 && ai.packs.length > 1;
            const perDollar = Math.round(t.credits / t.price);
            const basePerDollar = ai.packs[0].credits / ai.packs[0].price;
            const extra = Math.round((perDollar / basePerDollar - 1) * 100);
            return (
              <PackCard
                key={t.price}
                credits={formatCredits(t.credits)}
                price={t.price}
                drafts={drafts(t.credits)}
                note={best ? 'Best value' : extra >= 5 ? `${extra}% more per $` : undefined}
              />
            );
          })}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Or choose your own amount on the website: {formatCredits(ai.custom.creditsPerDollar)} credits for every $1, from $
          {ai.custom.minDollars}.
        </ThemedText>
      </View>

      <View style={styles.section}>
        <SectionHead title="Questions" />
        <View style={styles.faq}>
          <Faq q="Do trips I'm invited to count toward my limit?" a="No. Only trips you own count. Join as many friends' trips as you like." />
          <Faq q="Does everyone on a trip need a paid plan?" a="No. One paid planner can invite the whole group. Friends on Free can join, plan, vote and comment." />
          <Faq q="Are the points guides free?" a="Yes. Program guides and how-tos are free for everyone. The wallet, points deals and calculators come with Explorer and Planner." />
          <Faq
            q="What happens to AI credits I don't use?"
            a="Plan credits roll over for one month. Your plan's credits are always used first, and credits from packs never expire."
          />
          <Faq
            q="How does forwarding booking emails work?"
            a="Each trip gets its own email address. Forward a confirmation from your account email and we read it with AI, using a few credits, then show the plans for you to add. Files land in the trip's Files tab."
          />
        </View>
      </View>

      <View style={[styles.business, { borderColor: tint('40'), backgroundColor: tint('0A') }]}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Run a hotel, restaurant or place to visit?
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          Claim its page for free.{' '}
          <Link href="/business">
            <ThemedText style={{ color: Accent, fontWeight: '600' }}>Get started →</ThemedText>
          </Link>
        </ThemedText>
      </View>
    </Screen>
  );
}

function Highlight({ icon, title, text, paid }: { icon: string; title: string; text: string; paid?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.highlight, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.iconBubble, { backgroundColor: tint('1F') }]}>
        <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{icon}</ThemedText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {title}
          </ThemedText>
          {paid && <Tag label="Paid plans" />}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {text}
        </ThemedText>
      </View>
    </View>
  );
}

function Tag({ label, solid }: { label: string; solid?: boolean }) {
  return (
    <View style={[styles.tag, { backgroundColor: solid ? Accent : tint('1F') }]}>
      <ThemedText type="smallBold" style={{ color: solid ? '#fff' : Accent, fontSize: 12, lineHeight: 16 }}>
        {label}
      </ThemedText>
    </View>
  );
}

function PlanCard({
  plan: p,
  lines,
  soon,
  current,
  signedIn,
  recommended,
}: {
  plan: Plan;
  lines: string[];
  soon: string[];
  current: boolean;
  signedIn: boolean;
  recommended: boolean;
}) {
  const theme = useTheme();
  const free = p.pricePerYear === 0;
  const canChoose = !current && (free ? !signedIn || canSwitchPlanInApp : canSwitchPlanInApp);
  const label = current ? 'Your plan' : free ? (signedIn ? 'Choose Free' : 'Start free') : canSwitchPlanInApp ? `Choose ${p.name}` : 'Coming soon';
  const highlight = recommended && !current;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
        // A 2px border would push the content down 1px: take it back from the padding so every card lines up.
        highlight && { borderColor: Accent, borderWidth: 2, padding: Spacing.four - 1, backgroundColor: tint('0A') },
        current && { borderColor: Accent, borderWidth: 2, padding: Spacing.four - 1 },
      ]}>
      <View style={styles.cardTop}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {p.name}
        </ThemedText>
        {current ? <Tag label="Current" solid /> : recommended ? <Tag label="Recommended" solid /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {p.audience}
      </ThemedText>
      <View style={styles.priceRow}>
        <ThemedText style={styles.price}>${p.pricePerYear}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: 8 }}>
          {free ? 'forever' : '/ year'}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }} numberOfLines={1}>
        {free ? 'No card needed' : `About $${(p.pricePerYear / 12).toFixed(2)}/mo, billed yearly`}
      </ThemedText>

      <Pressable
        accessibilityRole="button"
        disabled={!canChoose}
        onPress={() => {
          if (!signedIn) return router.push('/sign-in');
          setPlan(p.id);
          router.push('/trips');
        }}
        style={({ pressed }) => [
          styles.cta,
          highlight || (free && !current) ? { backgroundColor: Accent } : { backgroundColor: theme.backgroundSelected },
          { opacity: !canChoose && !current ? 0.55 : pressed ? 0.85 : 1 },
        ]}>
        <ThemedText type="smallBold" style={{ color: highlight || (free && !current) ? '#fff' : theme.text }}>
          {label}
        </ThemedText>
      </Pressable>

      <View style={{ gap: Spacing.two }}>
        {lines.map((f) => (
          <Check key={f} text={f} strong={f.startsWith('Everything in')} />
        ))}
        {soon.map((f) => (
          <View key={f} style={styles.checkRow}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.checkMark}>
              ○
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
              Soon: {f}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

function Check({ text, strong }: { text: string; strong?: boolean }) {
  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkDot, { backgroundColor: tint('24') }]}>
        <ThemedText style={{ color: Accent, fontSize: 11, lineHeight: 14, fontWeight: '800' }}>✓</ThemedText>
      </View>
      <ThemedText type={strong ? 'smallBold' : 'small'} style={{ flex: 1 }}>
        {text}
      </ThemedText>
    </View>
  );
}

function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="subtitle" style={{ fontSize: 26, lineHeight: 34 }}>
        {title}
      </ThemedText>
      {lead ? (
        <ThemedText themeColor="textSecondary" style={{ maxWidth: 760 }}>
          {lead}
        </ThemedText>
      ) : null}
    </View>
  );
}

function PackCard({ credits, price, drafts, note }: { credits: string; price: number; drafts: number; note?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.pack, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.cardTop}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {credits} credits
        </ThemedText>
        {note ? <Tag label={note} /> : null}
      </View>
      <ThemedText style={[styles.price, { fontSize: 30, lineHeight: 36 }]}>${price}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        About {drafts} trip drafts
      </ThemedText>
      <View style={[styles.cta, { backgroundColor: theme.backgroundSelected, opacity: 0.7, marginTop: Spacing.one }]}>
        <ThemedText type="smallBold">Coming soon</ThemedText>
      </View>
    </View>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => setOpen(!open)}
      style={[styles.faqItem, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.cardTop}>
        <ThemedText type="smallBold" style={{ fontSize: 16, flex: 1 }}>
          {q}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ fontSize: 20 }}>
          {open ? '–' : '+'}
        </ThemedText>
      </View>
      {open && <ThemedText themeColor="textSecondary">{a}</ThemedText>}
    </Pressable>
  );
}

/**
 * Every feature by plan. Wide screens show all four plans; on a phone it's Free beside one paid plan,
 * picked with chips, so the columns stay readable.
 */
function CompareTable({ aiCell }: { aiCell: (id: PlanId) => string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 720;
  const [paidPick, setPaidPick] = useState<PlanId>(RECOMMENDED);
  const shown = narrow ? PLANS.filter((p) => p.id === 'free' || p.id === paidPick) : PLANS;
  const cell = (v: CompareValue, label: string, id: PlanId) => {
    if (label === 'AI credits') return <ThemedText type="smallBold" style={{ textAlign: 'center' }}>{aiCell(id)}</ThemedText>;
    if (v === true)
      return (
        <View style={[styles.checkDot, styles.cellDot, { backgroundColor: tint('24') }]} accessibilityLabel="Included">
          <ThemedText style={{ color: Accent, fontSize: 13, lineHeight: 16, fontWeight: '800' }}>✓</ThemedText>
        </View>
      );
    if (v === false)
      return (
        <ThemedText themeColor="textSecondary" accessibilityLabel="Not included" style={{ opacity: 0.5 }}>
          –
        </ThemedText>
      );
    if (v === 'Soon') return <Tag label="Soon" />;
    return <ThemedText type="smallBold">{v}</ThemedText>;
  };
  return (
    <View style={styles.section}>
      <SectionHead title="Compare plans" lead="Everything that's included, plan by plan." />
      {narrow && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {PLANS.filter((p) => p.id !== 'free').map((p) => (
            <Chip key={p.id} label={`Free vs ${p.name}`} selected={paidPick === p.id} onPress={() => setPaidPick(p.id)} />
          ))}
        </View>
      )}
      <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
        <View style={[styles.row, styles.headRow, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.label} />
          {shown.map((p) => (
            <View key={p.id} style={styles.col}>
              <ThemedText type="smallBold" style={p.id === RECOMMENDED ? { color: Accent } : undefined}>
                {p.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.pricePerYear === 0 ? '$0' : `$${p.pricePerYear}/yr`}
              </ThemedText>
            </View>
          ))}
        </View>
        {COMPARE.map((section) => (
          <View key={section.title}>
            <View style={[styles.sectionRow, { backgroundColor: tint('0F') }]}>
              <ThemedText type="smallBold" style={{ letterSpacing: 0.3 }}>
                {section.title}
              </ThemedText>
            </View>
            {section.rows.map((row, i) => (
              <View
                key={row.label}
                style={[styles.row, i < section.rows.length - 1 && { borderBottomWidth: 1, borderColor: theme.backgroundElement }]}>
                <View style={styles.label}>
                  <ThemedText type="small">{row.label}</ThemedText>
                  {row.hint ? (
                    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                      {row.hint}
                    </ThemedText>
                  ) : null}
                </View>
                {shown.map((p) => (
                  <View key={p.id} style={styles.col}>
                    {cell(row.values[p.id], row.label, p.id)}
                  </View>
                ))}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  eyebrow: { paddingHorizontal: Spacing.three, paddingVertical: 4, borderRadius: 999 },
  heroTitle: { textAlign: 'center', letterSpacing: -0.5 },
  heroLead: { textAlign: 'center', maxWidth: 640, fontSize: 18, lineHeight: 27 },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.three },
  highlight: { flexGrow: 1, flexBasis: 280, flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three, alignItems: 'flex-start' },
  iconBubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, alignSelf: 'center' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.four },
  card: { flexGrow: 1, flexBasis: 230, borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  price: { fontSize: 44, lineHeight: 50, fontWeight: '700', letterSpacing: -1 },
  cta: { borderRadius: 999, paddingVertical: 12, alignItems: 'center' },
  checkRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  checkDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkMark: { width: 18, textAlign: 'center' },
  section: { gap: Spacing.three, marginTop: Spacing.five + Spacing.two },
  table: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 12, paddingHorizontal: Spacing.three },
  headRow: { paddingVertical: Spacing.three },
  sectionRow: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  label: { flex: 2.4, gap: 2 },
  col: { flex: 1, alignItems: 'center' },
  cellDot: { width: 22, height: 22, borderRadius: 11 },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  pack: { flexGrow: 1, flexBasis: 200, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  faq: { gap: 0 },
  business: { marginTop: Spacing.five, borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.one, alignItems: 'center' },
  faqItem: { borderBottomWidth: 1, paddingVertical: Spacing.three, gap: Spacing.two },
});
