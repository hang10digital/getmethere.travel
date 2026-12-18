import { router } from 'expo-router';
import { useProVisible } from '@/lib/site-settings';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Eyebrow, Faq, Highlight, SectionHead, Tag, tint } from '@/components/pricing-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { draftCredits, useAiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { creditUses, draftsLabel } from '@/lib/credit-uses';
import { usePageMeta } from '@/lib/page-meta';
import { MONTHLY_ALLOWANCE, planById, TRAVELLER_PLANS } from '@/lib/plans';
import { selectCurrentUser, useStore } from '@/lib/store';

/**
 * How Travel credits work, the way /pricing explains plans: what they are, what they pay for, how many come
 * with each plan, what's free first each month, and the packs. Topping up itself is /credits.
 * Numbers come from Admin → AI (credits, packs) and plans.ts (allowances, per-use costs).
 */
export default function CreditsAboutScreen() {
  const proOn = useProVisible();
  usePageMeta({ title: 'How Travel credits work', description: 'Travel credits run the AI trip planner, the trip assistant, booking emails and extra flight searches, on every plan. Packs never expire.' });
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const ai = useAiSettings();
  const perDraft = draftCredits(ai);
  const wide = useWindowDimensions().width >= 720;
  const uses = creditUses(ai);
  const smallest = ai.packs[0];

  return (
    <Screen>
      <View style={[styles.hero, wide && { paddingTop: Spacing.five }]}>
        <View style={{ alignItems: 'center' }}>
          <Eyebrow label="✨ Travel credits" />
        </View>
        <ThemedText {...heading(1)} type="title" style={[styles.heroTitle, !wide && { fontSize: 34, lineHeight: 40 }]}>
          Pay for the clever bits only when you use them.
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.heroLead}>
          Planning is free. The AI planner, the trip assistant, reading your booking emails and extra flight searches cost us a little each time, so they run on
          Travel credits. Every plan can use them, and a {`$${smallest.price}`} pack drafts about {Math.floor(smallest.credits / perDraft)} whole trips.
        </ThemedText>
        <View style={styles.ctaRow}>
          <Button label="Top up credits" onPress={() => router.push('/credits')} />
          <Button label="See plans" variant="secondary" onPress={() => router.push('/pricing')} />
        </View>
      </View>

      <View style={styles.highlights}>
        <Highlight icon="🌍" title="On every plan" text="Free included. No AI feature is locked behind a plan: if you have credits, it works." tag="Every plan" />
        <Highlight icon="📅" title="Credits every month" text="Paid plans add credits on the 1st. They roll over for a month if you don't use them." />
        <Highlight icon="♾️" title="Packs never expire" text="Top up once and keep them. Your plan's credits are always used first." />
      </View>

      <View style={styles.section}>
        <SectionHead title="What credits pay for" lead="AI is charged by how much it really works, so these are typical amounts. Short questions cost less, long trips cost more." />
        <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
          {uses.map((u, i) => (
            <View key={u.title} style={[styles.row, i > 0 && { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
              <View style={[styles.icon, { backgroundColor: tint('1A') }]}>
                <ThemedText style={{ fontSize: 18, lineHeight: 22 }}>{u.icon}</ThemedText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">{u.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {u.text}
                </ThemedText>
              </View>
              <ThemedText type="smallBold" style={{ textAlign: 'right', minWidth: 110 }}>
                {u.credits}
              </ThemedText>
            </View>
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Everything else is free and never touches your credits: itineraries, budgets, maps, guides, hotel search and typing plans in yourself.
        </ThemedText>
      </View>

      <View style={styles.section}>
        <SectionHead title="Credits with your plan" lead="Added on the 1st of every month. New accounts also get welcome credits to try the AI." />
        <View style={styles.plans}>
          {TRAVELLER_PLANS.map((p) => {
            const n = p.id === 'free' ? ai.trial : (ai.monthly[p.id] ?? 0);
            const mine = user?.plan === p.id;
            return (
              <View
                key={p.id}
                style={[styles.planTile, { backgroundColor: theme.backgroundElement }, mine && { borderWidth: 2, borderColor: Accent, padding: Spacing.three - 2 }]}>
                <View style={styles.tileTop}>
                  <ThemedText type="smallBold">{p.name}</ThemedText>
                  {mine ? <Tag label="Your plan" solid /> : null}
                </View>
                <ThemedText style={styles.tileNum}>{formatCredits(n)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {p.id === 'free' ? 'once, to try' : 'every month'} · about {draftsLabel(Math.floor(n / perDraft), 'draft')}
                </ThemedText>
              </View>
            );
          })}
        </View>
        {proOn ? <ThemedText type="small" themeColor="textSecondary">
          Plan trips for clients? Professional comes with {formatCredits(ai.monthly.planner ?? 0)} credits a month, ${planById('planner').pricePerYear} a year.
        </ThemedText> : null}
      </View>

      <View style={styles.section}>
        <SectionHead title="Free every month, before any credits" lead="Flight searches and flight number lookups come with free ones each month. Credits only start after those." />
        <View style={[styles.table, { borderColor: theme.backgroundSelected }]}>
          <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="smallBold" style={{ flex: 1.6 }}>
              Each month
            </ThemedText>
            {TRAVELLER_PLANS.map((p) => (
              <ThemedText key={p.id} type="smallBold" style={styles.cell}>
                {p.name}
              </ThemedText>
            ))}
          </View>
          {(
            [
              ['Live flight searches', 'flight_search'],
              ['Flight number lookups', 'flight_lookup'],
              ['Flights with live updates', 'flight_watch'],
              ['Voice questions', 'voice'],
            ] as const
          ).map(([label, k]) => (
            <View key={k} style={[styles.row, { borderTopWidth: 1, borderColor: theme.backgroundElement }]}>
              <ThemedText type="small" style={{ flex: 1.6 }}>
                {label}
              </ThemedText>
              {TRAVELLER_PLANS.map((p) => (
                <ThemedText key={p.id} type="small" style={styles.cell}>
                  {MONTHLY_ALLOWANCE[k][p.id].toLocaleString()}
                </ThemedText>
              ))}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHead title="Packs" lead="One payment, no subscription. Bigger packs give more credits per dollar." />
        <View style={styles.plans}>
          {ai.packs.map((p, i) => (
            <View key={p.price} style={[styles.planTile, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.tileTop}>
                <ThemedText style={styles.tileNum}>${p.price}</ThemedText>
                {i === ai.packs.length - 1 && ai.packs.length > 1 ? <Tag label="Best value" /> : null}
              </View>
              <ThemedText type="small">{formatCredits(p.credits)} credits</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                About {draftsLabel(Math.floor(p.credits / perDraft))}
              </ThemedText>
            </View>
          ))}
        </View>
        <View style={styles.ctaRowLeft}>
          <Button label="Top up credits" onPress={() => router.push('/credits')} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            Or choose your own amount on the website: {formatCredits(ai.custom.creditsPerDollar)} credits for every $1, from ${ai.custom.minDollars}. Packs go on sale when payments are connected.
          </ThemedText>
        </View>
      </View>

      <View style={[styles.section, { maxWidth: 820 }]}>
        <SectionHead title="Questions" />
        <View>
          <Faq q="Which credits are used first?" a="Your plan's credits from last month that rolled over, then this month's, then credits from packs and welcome credits. That way pack credits last the longest." />
          <Faq q="Do credits expire?" a="Plan credits roll over for one month and then expire. Credits from packs and welcome credits never expire." />
          <Faq q="Can I use the AI on the Free plan?" a="Yes. Every AI feature works on every plan as long as you have credits. Free starts with welcome credits, and anyone can top up with a pack." />
          <Faq q="What happens when I run out?" a="Nothing you've made is touched. AI features wait until you top up or your plan's credits arrive on the 1st. Flight searches show recent prices, and you can type flights in yourself." />
          <Faq q="Why credits and not unlimited AI?" a="Every AI answer and live flight search costs us real money. Credits keep plans cheap for everyone and mean you only pay more if you use a lot." />
          <Faq q="Can I share credits with friends on my trip?" a={`Not yet. Each person uses their own credits for what they ask.${proOn ? ' Shared credits are coming for the Professional plan.' : ''}`} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  heroTitle: { textAlign: 'center', letterSpacing: -0.5, maxWidth: 820 },
  heroLead: { textAlign: 'center', maxWidth: 680, fontSize: 18, lineHeight: 27 },
  ctaRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap', justifyContent: 'center', marginTop: Spacing.one },
  ctaRowLeft: { flexDirection: 'row', gap: Spacing.three, flexWrap: 'wrap', alignItems: 'center' },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.four },
  section: { gap: Spacing.three, marginTop: Spacing.five + Spacing.two },
  table: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 12, paddingHorizontal: Spacing.three },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, textAlign: 'center' },
  plans: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  planTile: { flexGrow: 1, flexBasis: 160, borderRadius: 16, padding: Spacing.three, gap: 2 },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, minHeight: 26 },
  tileNum: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5 },
});
