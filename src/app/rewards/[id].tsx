import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { brandStyles, LinkPill, LoyaltyBox, PillRow, PlainPill, QuietLinks } from '@/components/brand-ui';
import { ArticleColumns, articleStyles, Callout, PointList, TextCards, ToolsEnd, type ArticleSection, type GlanceFact, type ToolLink } from '@/components/article-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { CardTile, MarkLogo, StatusBadge } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo } from '@/lib/airline-guide';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { cardsOf, fullName, partnerOf, rewardsById, rewardsMark, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { centsLabel, pointValue, STATUS_GOALS } from '@/lib/points';
import { learnById } from '@/lib/rewards-learn';
import { selectMyWallet, useStore } from '@/lib/store';
import { ALLIANCE_NAMES, currenciesOf, statusIn, type Wallet } from '@/lib/wallet';
import { tierMetal } from '@/lib/wallet-art';

/**
 * A rewards program's guide, kept light like the airline and hotel brand pages: what it is, how you
 * earn, the status tiers (yours marked), where points move, the good uses, and when it was checked.
 * Bundled data only, so a visit costs nothing.
 */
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
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wallet = useStore(selectMyWallet);
  const cards = cardsOf(r);
  const tier = wallet ? statusIn(wallet, r.id) : undefined;
  const cardWidth = width < 520 ? 132 : 168;

  const into = r.kind === 'card' ? [] : transfersInto(r.id);
  const cents = pointValue(r.id);
  const alliance = (r.airlines ?? []).map((c) => airlineInfo(c)?.alliance).find(Boolean);
  const glance: GlanceFact[] = [
    { icon: 'wallet', label: 'Points are called', value: r.unit === 'Miles' || r.unit === 'Avios' ? r.unit : r.unit[0].toUpperCase() + r.unit.slice(1) },
    ...(cents !== undefined ? [{ icon: 'sliders' as const, label: 'Our value', value: `About ${centsLabel(cents)} each` }] : []),
    ...(alliance ? [{ icon: 'globe' as const, label: 'Alliance', value: ALLIANCE_NAMES[alliance] }] : []),
    ...(r.tiers?.length ? [{ icon: 'up' as const, label: 'Status tiers', value: `${r.tiers.length}, ${r.tiers[0].name} to ${r.tiers[r.tiers.length - 1].name}` }] : []),
    ...(r.kind === 'card' && r.transfers?.length ? [{ icon: 'copy' as const, label: 'Transfer partners', value: `${r.transfers.length}` }] : []),
    ...(into.length ? [{ icon: 'copy' as const, label: 'Card points move in from', value: into.map((t) => SHORT_CARD[t.from.id] ?? t.from.name).join(', ') }] : []),
    { icon: 'check', label: 'Checked', value: r.checked },
  ];

  const sections: ArticleSection[] = [
    { id: 'earn', heading: 'How you earn', body: <PointList items={r.earn} icon="plus" /> },
  ];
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
  const moves = <Transfers r={r} />;
  if ((r.kind === 'card' && r.transfers?.length) || into.length) {
    sections.push({ id: 'transfers', heading: r.kind === 'card' ? 'Where points go' : 'Moving points in', body: moves });
  }
  sections.push({ id: 'uses', heading: 'Good uses', body: <TextCards items={r.uses} /> });
  if (r.goodToKnow.length) sections.push({ id: 'good-to-know', heading: 'Good to know', body: <PointList items={r.goodToKnow} icon="info" /> });

  const tools: ToolLink[] = [
    ...(cents !== undefined ? [{ href: `/rewards/tools/award-value?program=${r.id}`, icon: 'sliders' as const, title: 'Is it worth it?', note: `Check what your ${r.unit.toLowerCase()} get you on an award.` }] : []),
    ...(STATUS_GOALS[r.id] ? [{ href: `/rewards/tools/status?program=${r.id}`, icon: 'up' as const, title: 'Status calculator', note: `How far you are from the next ${r.name} tier.` }] : []),
    ...(r.kind === 'card' ? [{ href: `/rewards/tools/transfers?program=${r.id}`, icon: 'copy' as const, title: 'Transfer calculator', note: 'What your points become with each partner.' }] : []),
    r.kind === 'hotel'
      ? { href: '/hotels/points', icon: 'bed', title: 'Hotels on points', note: 'Hotels where your points go furthest.' }
      : { href: '/flights/points', icon: 'plane', title: 'Points deals', note: 'Award trips where points go furthest.' },
    { href: '/wallet', icon: 'wallet', title: 'Your wallet', note: 'Your cards, points and status in one place.' },
  ];
  const howTo = r.kind === 'card' ? 'transfers' : r.kind === 'hotel' ? 'hotel-points' : 'award-seats';
  const guide = learnById(howTo);

  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← All rewards programs
        </ThemedText>
      </Link>

      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <MarkLogo mark={rewardsMark(r)} size={64} />
        <View style={{ gap: 4, flexShrink: 1, flexGrow: 1, flexBasis: 220 }}>
          <ThemedText type="small" themeColor="textSecondary">
            {KIND_LABEL[r.kind]}
          </ThemedText>
          <ThemedText type="title" style={brandStyles.name}>
            {r.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{r.by}</ThemedText>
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
          Program guide · Checked {r.checked}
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
            <ThemedText type="small" themeColor="textSecondary">
              Checked {r.checked} against {r.by}&apos;s own pages. Programs change often, so check the details before you book or move points.
            </ThemedText>
          </>
        }
      />
    </Screen>
  );
}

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
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4, marginTop: -Spacing.one },
});
