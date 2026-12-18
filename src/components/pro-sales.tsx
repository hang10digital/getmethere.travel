import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Check, Eyebrow, Faq, Highlight, SectionHead, Tag, tint } from '@/components/pricing-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { canSwitchPlanInApp, setPlan } from '@/lib/api';
import { usePageTitle } from '@/lib/nav-trail';
import { planById, STORAGE_MB, formatMb } from '@/lib/plans';
import { PRO_PLAN } from '@/lib/pro';
import type { User } from '@/lib/types';

/**
 * /pro for anyone not on the Professional plan: the sales page for travel planners (like /business for
 * places). On the plan, /pro is the planner's own profile editor instead (src/app/pro.tsx).
 */
export function ProSales({ user }: { user: User | null }) {
  usePageTitle('For travel planners');
  const theme = useTheme();
  const wide = useWindowDimensions().width >= 900;
  const plan = planById(PRO_PLAN);
  const lines = plan.features.filter((f) => !f.startsWith('Soon:'));
  const soon = plan.features.filter((f) => f.startsWith('Soon:')).map((f) => f.replace(/^Soon:\s*/, ''));

  const choose = () => {
    if (!user) return router.push('/sign-in');
    if (canSwitchPlanInApp) {
      setPlan(PRO_PLAN);
      return;
    }
    router.push('/support/contact');
  };
  const ctaLabel = !user ? 'Sign in to get started' : canSwitchPlanInApp ? `Choose ${plan.name}` : 'Ask us to upgrade you';

  return (
    <Screen>
      <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.heroText, wide && { flex: 1.15 }]}>
          <Eyebrow label="For travel planners" />
          <ThemedText {...heading(1)} type="title" style={[styles.heroTitle, !wide && { fontSize: 34, lineHeight: 40 }]}>
            Plan trips for clients, under your own name.
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.heroLead}>
            For travel advisors, agents and anyone who plans for others. Build the trip here, send your client a private link, and see
            what they think of every plan.
          </ThemedText>
          <View style={styles.ctaRow}>
            <Pressable accessibilityRole="button" onPress={() => jumpTo('plan')} style={({ pressed }) => [styles.cta, { backgroundColor: Accent }, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                See the plan
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/planners')}
              style={({ pressed }) => [styles.ctaGhost, { borderColor: tint('55') }, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Browse planners
              </ThemedText>
            </Pressable>
          </View>
        </View>
        <View style={[styles.heroArt, wide && { flex: 1 }]}>
          <ClientLinkPreview />
        </View>
      </View>

      <View style={styles.highlights}>
        <Highlight icon="🔗" title="Client links" basis={220} text="A private link to each trip. Your client needs no account, and you can switch it off any time." />
        <Highlight icon="👍" title="Client feedback" basis={220} text="Clients tap 👍 or 👎, comment on each plan, pick between options you offer and approve the trip." />
        <Highlight icon="👥" title="Clients" basis={220} text="Each client with their trips, and whether they’ve seen and approved them. No CRM to manage." />
        <Highlight icon="📱" title="On the trip" basis={220} text="During the trip their link opens on today’s plans, with times, booking numbers and directions." />
        <Highlight icon="🏷️" title="Your branding" basis={220} text="Your business name, logo and contact on client links and the printed PDF." />
        <Highlight icon="🧭" title="Get found" basis={220} text="A photo-led profile in Find a travel planner, with client reviews and trip requests." />
      </View>

      <View style={styles.section}>
        <SectionHead title="How it works" lead="Everything you already use to plan your own trips, plus the tools to hand one to a client." />
        <View style={styles.steps}>
          <Step n={1} title="Build" text="Plan the trip day by day, or start from one of your templates with new dates." />
          <Step n={2} title="Share" text="Make a private client link from the trip’s Clients tab and send it however you like." />
          <Step n={3} title="Hear back" text="Your client votes and comments on each plan. You change the trip and they see it live." />
          <Step n={4} title="Grow" text="Happy clients leave reviews on your profile, and new ones send you trip requests." />
        </View>
      </View>

      <View nativeID="plan" style={styles.section}>
        <SectionHead title="The Professional plan" lead="One yearly price. Everything travellers get on our top plan, plus your client tools." />
        <View style={styles.cards}>
          <View style={[styles.card, { borderColor: Accent, borderWidth: 2, backgroundColor: tint('0A') }]}>
            <View style={styles.cardTop}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {plan.name}
              </ThemedText>
              {user?.plan === PRO_PLAN ? <Tag label="Current" solid /> : null}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {plan.audience}
            </ThemedText>
            <View style={styles.priceRow}>
              <ThemedText style={styles.price}>${plan.pricePerYear}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: 8 }}>
                / year
              </ThemedText>
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -Spacing.two }}>
              About ${(plan.pricePerYear / 12).toFixed(2)}/mo, billed yearly
            </ThemedText>
            <Pressable accessibilityRole="button" onPress={choose} style={({ pressed }) => [styles.cta, { backgroundColor: Accent }, pressed && { opacity: 0.85 }]}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                {ctaLabel}
              </ThemedText>
            </Pressable>
            <View style={{ gap: Spacing.two }}>
              {lines.map((f) => (
                <Check key={f} text={f} strong={f.startsWith('Everything in')} />
              ))}
              {soon.map((f) => (
                <View key={f} style={styles.soonRow}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.soonMark}>
                    ○
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                    Soon: {f}
                  </ThemedText>
                </View>
              ))}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {canSwitchPlanInApp
                ? 'Payments are not connected yet, so choosing the plan here just switches it in the demo.'
                : 'Online payments open soon. Until then, ask us through Help & support and we’ll switch your account over.'}
            </ThemedText>
          </View>
          <View style={[styles.card, styles.whatYouKeep, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={{ fontSize: 18 }}>
              Also included
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Everything in the Jetsetter plan for travellers:
            </ThemedText>
            <View style={{ gap: Spacing.two }}>
              <Check text="Invite clients and co-planners to trips" />
              <Check text="Split costs and settle up" />
              <Check text="Forward booking emails into trips" />
              <Check text="Points wallet, deals and calculators" />
              <Check text="AI trip planner and trip assistant" />
              <Check text={`${formatMb(STORAGE_MB[PRO_PLAN])} of files per trip`} />
              <Check text="Priority support" />
            </View>
            <Pressable accessibilityRole="link" onPress={() => router.push('/pricing')}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Compare traveller plans →
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHead title="Questions" />
        <View>
          <Faq q="Do my clients need an account?" a="No. A client link opens the trip in any browser. They can vote and comment without signing up, and you can switch the link off any time." />
          <Faq q="Can clients see my prices or files?" a="No. Client links show the plan, not your costs, booking files or chat." />
          <Faq q="What if I only plan trips for myself and friends?" a="Then a traveller plan fits better. Jetsetter has everything here except the client tools, for less." />
          <Faq
            q="Can I upgrade from a traveller plan?"
            a="Yes. When online payments open, upgrading charges only the difference for the rest of your year. Until then, ask us and we’ll switch you over."
          />
          <Faq q="Is the directory listing paid placement?" a="No. Every listed planner is shown on the same terms. Reviews come only from your own clients." />
        </View>
      </View>

      <View style={[styles.band, { borderColor: tint('40'), backgroundColor: tint('0A') }]}>
        <ThemedText type="smallBold" style={{ fontSize: 18, textAlign: 'center' }}>
          Ready to plan your next client’s trip?
        </ThemedText>
        <Pressable accessibilityRole="button" onPress={choose} style={({ pressed }) => [styles.cta, { backgroundColor: Accent }, pressed && { opacity: 0.85 }]}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            {ctaLabel}
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

/** Scroll a section into view (web; on phones the page simply scrolls on). */
function jumpTo(id: string) {
  if (Platform.OS !== 'web') return;
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** A sketch of what a client sees: the planner's name on top, the trip, and their votes. */
function ClientLinkPreview() {
  const theme = useTheme();
  const rows: { time: string; title: string; vote: string }[] = [
    { time: '9:00', title: 'Breakfast at the hotel terrace', vote: '👍' },
    { time: '10:30', title: 'Private tour of the old town', vote: '👍' },
    { time: '14:00', title: 'Cooking class', vote: '💬 “Can we move this to day 3?”' },
  ];
  return (
    <View style={[styles.preview, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={[styles.previewHead, { backgroundColor: tint('14') }]}>
        <View style={[styles.logo, { backgroundColor: Accent }]}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            YT
          </ThemedText>
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">Your Travel Co.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Planned for Sam &amp; Alex
          </ThemedText>
        </View>
      </View>
      <View style={{ padding: Spacing.three, gap: Spacing.two }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Lisbon, day 2
        </ThemedText>
        {rows.map((r) => (
          <View key={r.time} style={[styles.previewRow, { borderColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary" style={{ width: 44 }}>
              {r.time}
            </ThemedText>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="small">{r.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                {r.vote}
              </ThemedText>
            </View>
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.previewNote}>
        What your client sees on their private link
      </ThemedText>
    </View>
  );
}

function Step({ n, title, text }: { n: number; title: string; text: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.step, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.stepNum, { backgroundColor: Accent }]}>
        <ThemedText type="smallBold" style={{ color: '#fff' }}>
          {n}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: Spacing.four, paddingTop: Spacing.three },
  heroWide: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.five },
  heroText: { gap: Spacing.three },
  heroTitle: { letterSpacing: -0.5 },
  heroLead: { maxWidth: 600, fontSize: 18, lineHeight: 27 },
  heroArt: { alignItems: 'center' },
  ctaRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  cta: { borderRadius: Radius.button, paddingVertical: 12, paddingHorizontal: Spacing.four, alignItems: 'center' },
  ctaGhost: { borderRadius: Radius.button, paddingVertical: 11, paddingHorizontal: Spacing.four, alignItems: 'center', borderWidth: 1 },
  preview: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  logo: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  previewRow: { flexDirection: 'row', gap: Spacing.two, paddingVertical: Spacing.two, borderTopWidth: 1 },
  previewNote: { textAlign: 'center', paddingBottom: Spacing.three, fontSize: 12 },
  highlights: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.four },
  section: { gap: Spacing.three, marginTop: Spacing.five + Spacing.two },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  step: { flexGrow: 1, flexBasis: 200, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  card: { flexGrow: 1, flexBasis: 300, borderWidth: 1, borderRadius: 20, padding: Spacing.four - 1, gap: Spacing.three },
  whatYouKeep: { padding: Spacing.four },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, minHeight: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  price: { fontSize: 44, lineHeight: 50, fontWeight: '700', letterSpacing: -1 },
  soonRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  soonMark: { width: 18, textAlign: 'center' },
  band: { marginTop: Spacing.five, borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three, alignItems: 'center' },
});
