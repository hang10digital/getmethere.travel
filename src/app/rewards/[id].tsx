import { RewardsStats } from '@/components/rewards-look';
import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { brandStyles, LinkPill, LoyaltyBox, PillRow, PlainPill, QuietLinks } from '@/components/brand-ui';
import { sweetSpotsFor } from '@/lib/sweet-spots';
import { ArticleColumns, articleStyles, Callout, Compare, Faq, IconCards, InfoTable, PointList, Rich, StatBox, Steps, TextCards, ToolsEnd, type ArticleSection, type GlanceFact, type ToolLink } from '@/components/article-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { CardTile, MarkLogo, StatusBadge } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo } from '@/lib/airline-guide';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { cardsOf, fullName, partnerOf, rewardsById, rewardsMark, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { centsLabel, dollars, pointValue, STATUS_GOALS } from '@/lib/points';
import { beginnerFor } from '@/lib/rewards-beginner';
import { REWARDS_READ, REWARDS_READS } from '@/lib/rewards-reads';
import { cardGuidesFor } from '@/lib/card-guides';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { learnById } from '@/lib/rewards-learn';
import { selectMyWallet, useStore } from '@/lib/store';
import { ALLIANCE_NAMES, currenciesOf, statusIn, type Wallet } from '@/lib/wallet';
import { tierMetal } from '@/lib/wallet-art';
import { articleLd, usePageMeta } from '@/lib/page-meta';
import { SomethingWrong } from '@/components/something-wrong';

/**
 * A rewards program's guide, kept light like the airline and hotel brand pages: what it is, how you
 * earn, the status tiers (yours marked), where points move, the good uses, and when it was checked.
 * Bundled data only, so a visit costs nothing.
 */
const readDayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export default function RewardsProgramScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = rewardsById(id);
  if (!r) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a guide for that program yet.</ThemedText>
        <Link href="/rewards">
          <ThemedText style={{ color: Accent }}>See all rewards programs →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <ProgramPage key={r.id} r={r} />;
}

function ProgramPage({ r }: { r: RewardsProgram }) {
  usePageMeta({
    title: `${r.name} guide`,
    description: `${r.name}: what the points are worth, how to earn them, status tiers and the best ways to spend them.`,
    jsonLd: articleLd({ title: `${r.name} guide`, description: `${r.name}: what the points are worth, how to earn them, status tiers and the best ways to spend them.`, path: `/rewards/${r.id}`, section: 'Points and miles' }),
  });
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wallet = useStore(selectMyWallet);
  const cards = cardsOf(r);
  const tier = wallet ? statusIn(wallet, r.id) : undefined;
  const cardWidth = width < 520 ? 132 : 168;

  const into = r.kind === 'card' ? [] : transfersInto(r.id);
  const cents = pointValue(r.id);
  const sources = REWARDS_READS[r.id];
  const readDay = sources ? readDayOf(REWARDS_READ) : undefined;
  const unitLower = r.unit === 'Miles' || r.unit === 'Avios' ? r.unit : r.unit.toLowerCase();
  const alliance = (r.airlines ?? []).map((c) => airlineInfo(c)?.alliance).find(Boolean);
  const glance: GlanceFact[] = [
    { icon: 'wallet', label: 'Points are called', value: r.unit === 'Miles' || r.unit === 'Avios' ? r.unit : r.unit[0].toUpperCase() + r.unit.slice(1) },
    ...(cents !== undefined ? [{ icon: 'sliders' as const, label: 'Our value', value: `About ${centsLabel(cents)} each` }] : []),
    ...(alliance ? [{ icon: 'globe' as const, label: 'Alliance', value: ALLIANCE_NAMES[alliance] }] : []),
    ...(r.tiers?.length ? [{ icon: 'up' as const, label: 'Status tiers', value: `${r.tiers.length}, ${r.tiers[0].name} to ${r.tiers[r.tiers.length - 1].name}` }] : []),
    ...(r.kind === 'card' && r.transfers?.length ? [{ icon: 'copy' as const, label: 'Transfer partners', value: `${r.transfers.length}` }] : []),
    ...(into.length ? [{ icon: 'copy' as const, label: 'Card points move in from', value: into.map((t) => SHORT_CARD[t.from.id] ?? t.from.name).join(', ') }] : []),
    { icon: 'check', label: sources ? 'Read' : 'Checked', value: readDay ?? r.checked },
  ];

  const b = beginnerFor(r.id);
  const sections: ArticleSection[] = [];
  if (b) {
    sections.push({
      id: 'what-points-get-you',
      heading: r.kind === 'card' ? 'What the points are worth' : r.kind === 'hotel' ? 'What a free night costs' : 'What points get you',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Rich text={b.pricing} />
          {b.examples?.length ? <InfoTable head={[r.kind === 'hotel' ? 'Hotel category' : 'Trip', 'Points']} rows={b.examples.map((e) => [e.trip, `**${e.price}**`])} note={b.examplesNote} /> : null}
          {cents !== undefined ? (
            <StatBox
              big={`≈ ${dollars((50000 * cents) / 100)}`}
              small={`What 50,000 ${unitLower} get you, used well`}
              note={`Our own estimate of ${centsLabel(cents)} each. Cash back or gift cards usually get less.`}
            />
          ) : null}
        </View>
      ),
    });
  }
  const cardGuides = cardGuidesFor(r.id);
  if (cardGuides.length) {
    sections.push({ id: 'cards', heading: 'Cards that earn it', body: <CardGuideTiles guides={cardGuides} /> });
  }
  sections.push({
    id: 'earn',
    heading: 'How you earn',
    body: (
      <View style={{ gap: Spacing.three }}>
        <PointList items={r.earn} icon="plus" />
        {b?.earnFast.length ? (
          <>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.subhead}>
              Quickest ways to build a balance
            </ThemedText>
            <TextCards items={b.earnFast} icon="up" />
          </>
        ) : null}
      </View>
    ),
  });
  if (r.tiers?.length) {
    sections.push({
      id: 'status',
      heading: 'Status',
      body: (
        <View style={{ gap: Spacing.three }}>
          {r.tiersNote ? <ThemedText themeColor="textSecondary">{r.tiersNote}</ThemedText> : null}
          <Grid minWidth={300} max={2} rowGap={Spacing.three}>
            {r.tiers.map((t) => {
              const mine = tier === t.name;
              return (
                <View key={t.name} style={[styles.tier, { borderColor: mine ? Accent : theme.backgroundSelected }]}>
                  <View style={styles.tierHead}>
                    <StatusBadge label={t.name} metal={tierMetal(r.tiers!.map((x) => x.name), t.name)} large />
                    <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
                      {t.needs}
                    </ThemedText>
                    {mine ? (
                      <ThemedText type="smallBold" style={{ color: Accent, marginLeft: 'auto' }}>
                        ✓ Yours
                      </ThemedText>
                    ) : null}
                  </View>
                  <ThemedText type="small">{t.perks}</ThemedText>
                </View>
              );
            })}
          </Grid>
        </View>
      ),
    });
  }
  const hasMoves = (r.kind === 'card' && !!r.transfers?.length) || into.length > 0;
  if (b || hasMoves) {
    sections.push({
      id: 'partners',
      heading: r.kind === 'card' ? 'Where points go' : 'Partners',
      body: (
        <View style={{ gap: Spacing.three }}>
          {b ? <Rich text={b.partners} /> : null}
          {hasMoves ? <Transfers r={r} /> : null}
        </View>
      ),
    });
  }
  if (b) {
    sections.push({
      id: 'how-to-book',
      heading: r.kind === 'card' ? 'How to use your points' : r.kind === 'hotel' ? 'How to book a free night' : 'How to book an award',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Steps items={b.book.map((t, i) => ({ title: STEP_TITLES[r.kind][i] ?? `Step ${i + 1}`, text: t }))} />
          <Callout kind="note" title={r.kind === 'card' ? 'Fees' : 'What you pay on top'} text={b.fees} />
        </View>
      ),
    });
    sections.push({
      id: 'changes-and-family',
      heading: r.kind === 'card' ? 'Rules and sharing' : 'Changes, cancelling and family',
      body: (
        <IconCards
          items={[
            { icon: 'calendar', title: r.kind === 'card' ? 'Transfers' : 'Changes and cancelling', text: b.changes },
            { icon: 'users', title: 'Family and sharing', text: b.family },
          ]}
        />
      ),
    });
  }
  sections.push({ id: 'uses', heading: 'Good uses', body: <TextCards items={r.uses} /> });
  const spots = sweetSpotsFor(r.id);
  if (spots.length) {
    sections.push({
      id: 'sweet-spots',
      heading: 'Sweet spots',
      body: (
        <View style={{ gap: Spacing.three }}>
          <TextCards items={spots.map((sp) => `**${sp.title}**: ${sp.price}. ${sp.why}`)} icon="tag" />
          <Rich text="More awards that cost fewer points than you'd expect: [all sweet spots](/rewards/sweet-spots)." small />
        </View>
      ),
    });
  }
  // The beginner sections already cover expiry and family sharing, so those lines aren't repeated.
  const goodToKnow = b ? r.goodToKnow.filter((l) => !/expire|family sharing|household|pool/i.test(l)) : r.goodToKnow;
  if (goodToKnow.length) sections.push({ id: 'good-to-know', heading: 'Good to know', body: <PointList items={goodToKnow} icon="info" /> });
  if (b?.faq.length) sections.push({ id: 'faq', heading: 'Questions people ask', body: <Faq items={b.faq} /> });

  const tools: ToolLink[] = [
    ...(cents !== undefined ? [{ href: `/rewards/tools/award-value?program=${r.id}`, icon: 'sliders' as const, title: 'Is it worth it?', note: `Check what your ${r.unit.toLowerCase()} get you on an award.` }] : []),
    ...(STATUS_GOALS[r.id] ? [{ href: `/rewards/tools/status?program=${r.id}`, icon: 'up' as const, title: 'Status calculator', note: `How far you are from the next ${r.name} tier.` }] : []),
    ...(r.kind === 'card' ? [{ href: `/rewards/tools/transfers?program=${r.id}`, icon: 'copy' as const, title: 'Transfer calculator', note: 'What your points become with each partner.' }] : []),
    r.kind === 'hotel'
      ? { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Hotels where your points go furthest.' }
      : { href: '/flights/points', icon: 'plane', title: 'Points deals', note: 'Award trips where points go furthest.' },
    { href: '/settings/wallet', icon: 'wallet', title: 'Your wallet', note: 'Your cards, points and status in one place.' },
  ];
  const howTo = r.kind === 'card' ? 'transfers' : r.kind === 'hotel' ? 'hotel-points' : 'award-seats';
  const guide = learnById(howTo);

  return (
    <Screen>
      <BackLink parent={{ label: 'All rewards programs', href: '/rewards' }} title={r.name} />

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <MarkLogo mark={rewardsMark(r)} size={64} />
        <View style={{ gap: 4, flexShrink: 1, flexGrow: 1, flexBasis: 220 }}>
          <ThemedText type="small" themeColor="textSecondary">
            {KIND_LABEL[r.kind]}
          </ThemedText>
          <ThemedText {...heading(1)} type="title" style={brandStyles.name}>
            {r.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{r.by}</ThemedText>
          <View style={{ marginTop: 6 }}>
            <RewardsStats kind="program" id={r.id} />
          </View>
        </View>
        {cards.length ? (
          <View style={styles.cards}>
            {cards.slice(0, 2).map((c) => (
              <CardTile key={c.id} card={c} width={cardWidth} />
            ))}
          </View>
        ) : null}
      </View>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          Program guide · {readDay ? `Read ${readDay}` : `Checked ${r.checked}`}
        </ThemedText>
        <Pressable onPress={() => Linking.openURL(r.site)} accessibilityRole="link">
          <ThemedText type="small" style={{ color: Accent }}>
            {fullName(r)} website ↗
          </ThemedText>
        </Pressable>
      </View>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            <ThemedText style={articleStyles.dek}>{r.summary}</ThemedText>
            {b ? (
              <View style={{ gap: Spacing.three }}>
                <Callout kind="tip" label="Best for" title="" text={b.bestFor} />
                <Compare good={{ title: 'Why people like it', items: b.pros }} poor={{ title: 'Watch out for', items: b.cons }} />
              </View>
            ) : null}
            <Yours r={r} wallet={wallet} />
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <>
            {guide ? (
              <Callout kind="tip" title={guide.title} text={`${guide.blurb} [Read the how-to](/rewards/learn/${guide.id})`} />
            ) : null}
            <ToolsEnd items={tools} />
            <Related r={r} />
            {sources ? (
              <View style={{ gap: Spacing.one }}>
                <ThemedText type="smallBold">Sources (read {readDay})</ThemedText>
                {sources.map((s) => (
                  <Pressable key={s.url} onPress={() => Linking.openURL(s.url)} accessibilityRole="link">
                    <ThemedText type="small" style={{ color: Accent }}>
                      {s.label} ↗
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">
              {readDay ? `Every fact here was read on the pages listed above on ${readDay}, ${r.by}’s own first; anything we couldn’t confirm was left out.` : `Checked ${r.checked} against ${r.by}’s own pages.`} Programs change often, so check the details before you book or move points.
            </ThemedText>
          </>
        }
      />
      <SomethingWrong record={{ kind: 'rewards', key: r.id, label: r.name }} />
    </Screen>
  );
}

const STEP_TITLES: Record<RewardsProgram['kind'], string[]> = {
  airline: ['Join and log in', 'Search with points', 'Check and book', 'Keep it with your trip'],
  hotel: ['Join and log in', 'Search with points', 'Pick and book', 'Keep it with your trip'],
  card: ['Find the award', 'Link your account', 'Move the points', 'Book it'],
};

const SHORT_CARD: Record<string, string> = { 'amex-mr': 'Amex', 'chase-ur': 'Chase', 'capital-one-miles': 'Capital One', 'citi-ty': 'Citi', 'bilt-points': 'Bilt' };

/** What the reader's wallet says about this program: their status or that their cards earn it. */
function Yours({ r, wallet }: { r: RewardsProgram; wallet: Wallet | null }) {
  if (!wallet) return null;
  const balance = wallet.points.find((p) => p.id === r.id)?.balance;
  const amount = balance ? ` You have ${balance.toLocaleString('en-US')} ${r.unit}.` : '';
  if (r.kind === 'card') {
    if (!currenciesOf(wallet).some((c) => c.id === r.id)) return null;
    return <LoyaltyBox title={`Your cards earn ${r.name}`} lines={[`Move them to any partner below.${amount}`]} walletLabel="See your wallet" />;
  }
  const status = statusIn(wallet, r.id);
  if (!status) return <LoyaltyBox title={`Not in your wallet yet`} lines={[`Add ${fullName(r)} to see your status here and on flights and hotels.`]} walletLabel="Add it to your wallet" />;
  return (
    <LoyaltyBox
      title={status === 'member' ? `You're a member` : `You have ${status} status`}
      lines={[`${status === 'member' ? 'Add your status in your wallet to see it marked below.' : 'Your tier is marked below.'}${amount}`]}
      walletLabel="See your wallet"
    />
  );
}

/** Card programs: where the points go. Airline and hotel programs: which card points move in. */
function Transfers({ r }: { r: RewardsProgram }) {
  if (r.kind === 'card') {
    const list = r.transfers ?? [];
    if (!list.length) return null;
    // Partners with a guide first, then the rest in list order.
    const ours = list.filter((t) => partnerOf(t.to).href);
    const rest = list.filter((t) => !partnerOf(t.to).href);
    return (
      <View style={{ gap: Spacing.three }}>
        {r.transfersNote ? <ThemedText themeColor="textSecondary">{r.transfersNote}</ThemedText> : null}
        <PillRow>
          {ours.map((t) => {
            const p = partnerOf(t.to);
            return <LinkPill key={t.to} href={p.href as Href} label={`${p.name} · ${t.ratio}`} accent />;
          })}
          {rest.map((t) => (
            <PlainPill key={t.to} label={`${t.to} · ${t.ratio}`} />
          ))}
        </PillRow>
      </View>
    );
  }
  const into = transfersInto(r.id);
  if (!into.length) return null;
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText themeColor="textSecondary">Card points that move to this program, and at what rate.</ThemedText>
      <PillRow>
        {into.map((t) => (
          <LinkPill key={t.from.id} href={`/rewards/${t.from.id}` as Href} label={`${fullName(t.from)} · ${t.ratio}`} accent />
        ))}
      </PillRow>
    </View>
  );
}

/** Quiet links to the airline or hotel brand pages behind the program. */
function Related({ r }: { r: RewardsProgram }) {
  const links: { href: Href; label: string }[] = [];
  for (const code of r.airlines ?? []) {
    const a = airlineInfo(code);
    if (a) links.push({ href: airlineHref(a.code), label: `About ${a.name}` });
  }
  if (r.kind === 'hotel') {
    const b = brandOfProgram(r.id);
    if (b) links.push({ href: hotelBrandHref(b.id), label: `${b.name} hotels` });
  }
  return links.length ? <QuietLinks links={links} /> : null;
}

const KIND_LABEL = { airline: 'Airline program', hotel: 'Hotel program', card: 'Credit card points' } as const;

const styles = StyleSheet.create({
  cards: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  tier: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  subhead: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: Spacing.two },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4, marginTop: -Spacing.one },
});
