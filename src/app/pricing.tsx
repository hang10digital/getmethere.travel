import { Link, router, useLocalSearchParams } from 'expo-router';
import { useProVisible } from '@/lib/site-settings';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Check, Eyebrow, Faq, Highlight, SectionHead, Tag, tint } from '@/components/pricing-ui';
import { InfoHint } from '@/components/info-hint';
import { heading, ThemedText } from '@/components/themed-text';
import { Chip, Screen } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BUSINESS_PRICE_LABEL } from '@/lib/business';
import { creditsInPlainTerms, draftCredits, useAiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { canSwitchPlanInApp, setPlan } from '@/lib/api';
import { BIG_GROUP_LINE, COMPARE, FEATURE_HINTS, FOUNDING_OFFER, onFoundingPrice, MONTHLY_ALLOWANCE, planById, TRAVELLER_PLANS as PLANS, USE_CREDITS, type CompareValue, type Plan } from '@/lib/plans';
import { selectCurrentUser, useStore } from '@/lib/store';
import type { PlanId } from '@/lib/types';
import { usePageMeta } from '@/lib/page-meta';

/** "$19, $39 or $79". */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** The plan we point most people to. */
const RECOMMENDED: PlanId = 'explorer';

export default function PricingScreen() {
  const proOn = useProVisible();
  usePageMeta({ title: 'Plans and pricing', description: 'getmethere.travel is free to start. See what the Traveller, Explorer and Jetsetter plans add.' });
  const user = useStore(selectCurrentUser);
  const ai = useAiSettings();
  const perDraft = draftCredits(ai);
  const drafts = (n: number) => Math.floor(n / perDraft);
  const wide = useWindowDimensions().width >= 720;
  // "Top up credits" links here with ?show=credits: jump to the credit packs.
  const { show } = useLocalSearchParams<{ show?: string }>();
  useEffect(() => {
    if (show !== 'credits' || Platform.OS !== 'web') return; // ?show=trips: the trip-limit note above the cards
    const t = setTimeout(() => document.getElementById('credits')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    return () => clearTimeout(t);
  }, [show]);

  // The AI line on each plan comes from the admin's AI settings.
  const aiLine = (id: PlanId) => (id === 'free' ? `${formatCredits(ai.trial)} credits to try` : `${formatCredits(ai.monthly[id])} credits a month`);
  const aiHint = (id: PlanId) => {
    const n = id === 'free' ? ai.trial : ai.monthly[id];
    const plain = creditsInPlainTerms(n, ai);
    const what = plain.charAt(0).toUpperCase() + plain.slice(1);
    return id === 'free'
      ? `${what}, once, when you join. Top up with a pack any time; pack credits never expire.`
      : `${what}. Unused plan credits roll over for one month, and you can top up with a pack.`;
  };

  return (
    <Screen>
      <View style={[styles.hero, wide && { paddingTop: Spacing.five }]}>
        <View style={{ alignItems: 'center' }}>
          <Eyebrow label="Plans and pricing" />
        </View>
        <ThemedText {...heading(1)} type="title" style={[styles.heroTitle, !wide && { fontSize: 34, lineHeight: 40 }]}>
          Start planning for free.
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.heroLead}>
          Search, deals and booking links are free for everyone, your first 3 trips are free, and the AI runs on Travel credits on every
          plan. Upgrade for more trips, alerts that watch your trips and prices, planning with friends, booking emails and points tools.
        </ThemedText>
      </View>

      <View style={styles.highlights}>
        <Highlight icon="👥" eyebrow={`Traveller · $${planById('traveller').pricePerYear} a year`} title="Plan it together" text="Invite up to 10 people, vote on options, split costs and settle up. Joining is free for everyone you invite." />
        <Highlight icon="✈️" eyebrow={`Explorer · $${planById('explorer').pricePerYear} a year`} title="Never miss a change" text="Alerts for gap nights, clashes and price drops, live gate and delay updates, and booking emails added for you." />
        <Highlight icon="💎" eyebrow={`Jetsetter · $${planById('jetsetter').pricePerYear} a year`} title="Get more from your points" text="Alerts for transfer bonuses, better card offers and expiring points, plus room for 150 trips and 50 people." />
      </View>

      {show === 'trips' && user?.plan === 'free' ? (
        <View style={[styles.limitNote, { borderColor: `${Accent}40`, backgroundColor: `${Accent}0F` }]}>
          <ThemedText type="smallBold">{`You’ve used the ${planById('free').tripLimit} trips that come with Free.`}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Past trips count too, and you keep them all. Traveller plans up to 25 trips, and Explorer up to 50 and watches them for you.
          </ThemedText>
        </View>
      ) : null}

      {FOUNDING_OFFER ? (
        <View style={[styles.limitNote, { borderColor: `${Accent}40`, backgroundColor: `${Accent}0F` }]}>
          <ThemedText type="smallBold">Founding member prices, for a limited time</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`Join now and pay ${listOf(PLANS.filter(onFoundingPrice).map((p) => `$${p.pricePerYear}`))} a year instead of ${listOf(
              PLANS.filter(onFoundingPrice).map((p) => `$${p.listPricePerYear}`),
            )}. Your price stays locked for as long as you stay subscribed.`}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.cards}>
        {PLANS.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            lines={[...p.features.filter((f) => !f.startsWith('Soon:')), aiLine(p.id)]}
            hints={{ ...FEATURE_HINTS, [aiLine(p.id)]: aiHint(p.id) }}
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
      <Link href={'/support/contact?from=big-group' as never} style={{ alignSelf: 'center' }}>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', textDecorationLine: 'underline' }}>
          {BIG_GROUP_LINE}
        </ThemedText>
      </Link>

      <CompareTable aiCell={(id) => (id === 'free' ? `${formatCredits(ai.trial)} to try` : `${formatCredits(ai.monthly[id])} / mo`)} />

      <View style={styles.section} nativeID="credits">
        <SectionHead
          title="✨ Travel credit packs"
          lead={`The AI planner, trip assistant, booking emails, uploaded tickets and extra flight searches run on credits. A full trip draft uses about ${formatCredits(perDraft)}, and a question to the assistant far fewer. Anyone can add a pack, on any plan, Free included.`}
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
          {FOUNDING_OFFER ? (
            <Faq
              q="What is a founding price?"
              a="Paid plans cost less while we're new. Subscribe now and you keep that price for as long as your plan stays active, even after prices go up for new members. If you cancel and come back later, you pay the price at that time."
            />
          ) : null}
          <Faq q="Do trips I'm invited to count toward my limit?" a="No. Only trips you own count. Join as many friends' trips as you like." />
          <Faq q="Does everyone on a trip need a paid plan?" a="No. One paid planner can invite the whole group. Friends on Free can join, plan, vote and comment." />
          <Faq q="Are the points guides free?" a="Yes. Program guides, how-tos and the Wallet (type in your cards, status and balances) are free for everyone. Points deals, calculators and balances that update from statement emails come with Explorer and up." />
          <Faq
            q="What does Jetsetter add over Explorer?"
            a="More room (150 trips, 2 GB of files per trip, the most Travel credits), priority support, and first access to award seat alerts and fare drops from your home airport as they launch."
          />
          <Faq
            q="Can I upgrade part way through a year?"
            a="Yes. When online payments open, upgrading charges only the difference for the rest of your year, and a downgrade starts when your year renews."
          />
          {proOn ? <Faq q="I plan trips for clients. Which plan is mine?" a={`The Professional plan, $${planById('planner').pricePerYear} a year, has client links, your branding and a planner profile. See For travel planners.`} /> : null}
          <Faq
            q="What are Travel credits for?"
            a={`Anything that costs us money each time you use it: the AI planner and assistant, reading booking emails and tickets, and live flight searches and flight number lookups past your plan's free ones each month (${MONTHLY_ALLOWANCE.flight_search.free} searches and ${MONTHLY_ALLOWANCE.flight_lookup.free} lookups on Free, up to ${formatCredits(MONTHLY_ALLOWANCE.flight_search.jetsetter)} and ${MONTHLY_ALLOWANCE.flight_lookup.jetsetter} on Jetsetter). Past that a live search uses ${USE_CREDITS.flight_search} credits and a lookup ${USE_CREDITS.flight_lookup}. With none left you still see recent prices and can type flights in yourself.`}
          />
          <Faq
            q="What happens to Travel credits I don't use?"
            a="Plan credits roll over for one month. Your plan's credits are always used first, and credits from packs never expire."
          />
          <Faq
            q="How does forwarding booking emails work?"
            a="It comes with Explorer and up. Each trip gets its own email address. Forward a confirmation from your account email and we read it with AI, using a few credits, then show the plans for you to add. Files land in the trip's Files tab. You can also upload a ticket or confirmation (PDF or photo) to Files and tap Read with AI, or switch on reading new uploads automatically for a trip. Passports and IDs are never read: keep those details in Travel documents."
          />
          <Faq
            q="Can I use the AI on the Free plan?"
            a="Yes. The AI planner and trip assistant work on every plan as long as you have credits. Free comes with credits to try, and you can top up with a pack any time."
          />
        </View>
      </View>

      {proOn ? <View style={[styles.business, { borderColor: tint('40'), backgroundColor: tint('0A') }]}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Plan trips for clients?
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
          The Professional plan adds client links, your branding and a planner profile, ${planById('planner').pricePerYear} a year.{' '}
          <Link href="/pro">
            <ThemedText style={{ color: Accent, fontWeight: '600' }}>For travel planners →</ThemedText>
          </Link>
        </ThemedText>
      </View> : null}

      <View style={[styles.business, { marginTop: Spacing.three, borderColor: tint('40'), backgroundColor: tint('0A') }]}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Run a hotel, restaurant or place to visit?
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          Claim its page for free. The Business plan adds your logo, a Book direct button, your full stats and Featured spots, {BUSINESS_PRICE_LABEL} per listing.{' '}
          <Link href="/business">
            <ThemedText style={{ color: Accent, fontWeight: '600' }}>Get started →</ThemedText>
          </Link>
        </ThemedText>
      </View>
    </Screen>
  );
}

function PlanCard({
  plan: p,
  lines,
  soon,
  hints,
  current,
  signedIn,
  recommended,
}: {
  plan: Plan;
  lines: string[];
  soon: string[];
  hints: Record<string, string>;
  current: boolean;
  signedIn: boolean;
  recommended: boolean;
}) {
  const theme = useTheme();
  const free = p.pricePerYear === 0;
  const canChoose = !current && (free ? !signedIn || canSwitchPlanInApp : canSwitchPlanInApp);
  const label = current ? 'Your plan' : free ? (signedIn ? 'Choose Free' : 'Start free') : canSwitchPlanInApp ? `Choose ${p.name}` : 'Coming soon';
  const highlight = recommended && !current;
  const founding = onFoundingPrice(p);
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
        {founding ? (
          <ThemedText themeColor="textSecondary" accessibilityLabel={`Regular price $${p.listPricePerYear}`} style={styles.listPrice}>
            ${p.listPricePerYear}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: 8 }}>
          {free ? 'forever' : '/ year'}
        </ThemedText>
      </View>
      <ThemedText
        type={founding ? 'smallBold' : 'small'}
        themeColor={founding ? undefined : 'textSecondary'}
        style={[{ marginTop: -Spacing.two }, founding && { color: Accent }]}
        numberOfLines={1}>
        {free ? 'No card needed' : founding ? 'Founding price, locked in' : `About $${(p.pricePerYear / 12).toFixed(2)}/mo, billed yearly`}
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
          <Check key={f} text={f} strong={f.startsWith('Everything in')} hint={hints[f]} />
        ))}
        {soon.map((f) => (
          <View key={f} style={styles.checkRow}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.checkMark}>
              ○
            </ThemedText>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
                Soon: {f}
              </ThemedText>
              {hints[f] ? <InfoHint label={hints[f]} /> : null}
            </View>
          </View>
        ))}
      </View>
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
    if (label === 'Travel credits included') return <ThemedText type="smallBold" style={{ textAlign: 'center' }}>{aiCell(id)}</ThemedText>;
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
        <View style={[styles.row, styles.headRow, styles.stickyHead, { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected }]}>
          <View style={[styles.label, { justifyContent: 'center' }]}>
            <ThemedText type="smallBold">Features</ThemedText>
          </View>
          {shown.map((p) => (
            <View key={p.id} style={styles.col}>
              <ThemedText type="smallBold" style={p.id === RECOMMENDED ? { color: Accent } : undefined}>
                {p.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.pricePerYear === 0 ? '$0' : `$${p.pricePerYear}/yr`}
                {onFoundingPrice(p) ? (
                  <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'line-through', opacity: 0.7 }}>
                    {` $${p.listPricePerYear}`}
                  </ThemedText>
                ) : null}
              </ThemedText>
            </View>
          ))}
        </View>
        {COMPARE.map((section) => ({ ...section, rows: section.rows.filter((r) => PLANS.some((p) => r.values[p.id] !== false)) }))
          .filter((section) => section.rows.length > 0)
          .map((section) => (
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
                <View style={[styles.label, { flexDirection: 'row', alignItems: 'flex-start', gap: 4 }]}>
                  <ThemedText type="small" style={{ flexShrink: 1 }}>
                    {row.label}
                  </ThemedText>
                  {row.hint ? <InfoHint label={row.hint} /> : null}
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
  limitNote: { alignSelf: 'center', maxWidth: 640, width: '100%', borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4 },
  heroTitle: { textAlign: 'center', letterSpacing: -0.5 },
  heroLead: { textAlign: 'center', maxWidth: 640, fontSize: 18, lineHeight: 27 },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.three },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.four },
  card: { flexGrow: 1, flexBasis: 230, borderWidth: 1, borderRadius: 20, padding: Spacing.four, gap: Spacing.three },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  price: { fontSize: 44, lineHeight: 50, fontWeight: '700', letterSpacing: -1 },
  listPrice: { fontSize: 22, lineHeight: 28, marginBottom: 7, textDecorationLine: 'line-through', opacity: 0.7 },
  cta: { borderRadius: Radius.button, paddingVertical: 12, alignItems: 'center' },
  checkRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  checkMark: { width: 18, textAlign: 'center' },
  section: { gap: Spacing.three, marginTop: Spacing.five + Spacing.two },
  // 'clip' (not 'hidden') on web so the plan names row can stay stuck to the top while you scroll the table.
  table: { borderWidth: 1, borderRadius: 16, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden' },
  stickyHead: Platform.OS === 'web' ? ({ position: 'sticky', top: 0, zIndex: 5, borderBottomWidth: 1 } as object) : {},
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: 12, paddingHorizontal: Spacing.three },
  headRow: { paddingVertical: Spacing.three },
  sectionRow: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  label: { flex: 2.4, gap: 2 },
  col: { flex: 1, alignItems: 'center' },
  checkDot: { alignItems: 'center', justifyContent: 'center' },
  cellDot: { width: 22, height: 22, borderRadius: 11 },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  pack: { flexGrow: 1, flexBasis: 200, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  faq: { gap: 0 },
  business: { marginTop: Spacing.five, borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.one, alignItems: 'center' },
});
