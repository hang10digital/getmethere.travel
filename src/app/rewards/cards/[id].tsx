import { Link, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArticleColumns, Callout, Compare, IconCards, InfoTable, ToolsEnd, type ArticleSection, type GlanceFact, type ToolLink } from '@/components/article-ui';
import { brandStyles } from '@/components/brand-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { CardTile } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CARD_GUIDES, cardGuide, type CardGuide } from '@/lib/card-guides';
import { usePageMeta } from '@/lib/page-meta';
import { centsLabel, pointValue } from '@/lib/points';
import { fullName, rewardsById, rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { CARDS } from '@/lib/wallet';

/**
 * A single travel card's guide (/rewards/cards/<wallet card id>): who it suits, what it earns, the
 * yearly fee against its credits, lounges and status, then links to its points program and our tools.
 */
export default function CardGuideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = cardGuide(id);
  const card = CARDS.find((c) => c.id === id);
  usePageMeta(g && card ? { title: `${card.name.startsWith(card.issuer) ? card.name : `${card.issuer} ${card.name}`} guide`, description: g.bestFor } : null);
  if (!g || !card) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a guide to that card yet.</ThemedText>
        <Link href="/rewards">
          <ThemedText style={{ color: Accent }}>See all rewards guides →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <CardPage key={g.id} g={g} card={card} />;
}

function CardPage({ g, card }: { g: CardGuide; card: (typeof CARDS)[number] }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wallet = useStore(selectMyWallet);
  const mine = !!wallet?.cards.includes(g.id);
  const program = rewardsById(g.program);
  const cents = pointValue(g.program);
  const unit = program?.unit.toLowerCase() ?? 'points';

  const glance: GlanceFact[] = [
    { icon: 'wallet', label: 'Yearly fee', value: g.fee },
    { icon: 'up', label: 'Top earning', value: `${g.earn[0].rate}: ${g.earn[0].on}` },
    ...(program ? [{ icon: 'copy' as const, label: 'Earns', value: fullName(program) }] : []),
    ...(cents !== undefined ? [{ icon: 'sliders' as const, label: 'Our value', value: `About ${centsLabel(cents)} a point` }] : []),
    { icon: 'check', label: 'Checked', value: g.checked },
  ];

  const sections: ArticleSection[] = [
    {
      id: 'earning',
      heading: 'What it earns',
      body: <InfoTable head={['Earn', 'On']} rows={g.earn.map((e) => [`**${e.rate}**`, e.on])} note={cents !== undefined ? `Each ${unit === 'miles' ? 'mile' : 'point'} is worth about ${centsLabel(cents)} used well, by our estimate.` : undefined} />,
    },
    {
      id: 'fee-and-credits',
      heading: 'The fee, and what offsets it',
      body: (
        <View style={{ gap: Spacing.three }}>
          <InfoTable head={['Credit', 'What you get']} rows={g.credits.map((c) => [`**${c.title}**`, c.text])} />
          <Callout kind="note" title="Is the fee worth it?" text={g.worth} />
        </View>
      ),
    },
    { id: 'perks', heading: 'Lounges, partners and perks', body: <IconCards items={g.perks} /> },
    {
      id: 'welcome-offer',
      heading: 'Welcome offer',
      body: (
        <Callout
          kind="tip"
          title="Check the current offer"
          text={`Welcome offers change every few weeks, so we don’t quote them. Look at ${card.issuer}’s own page before you apply, and only apply if you can meet the spending needed without spending more than usual.`}
        />
      ),
    },
  ];

  const tools: ToolLink[] = [
    ...(program ? [{ href: rewardsHref(program.id), icon: 'globe' as const, title: `${fullName(program)} guide`, note: 'Transfer partners, how to book and the good uses.' }] : []),
    { href: `/rewards/tools?program=${g.program}`, icon: 'sliders', title: 'Is it worth it?', note: 'Check what your points get you on an award.' },
    { href: '/wallet', icon: 'wallet', title: mine ? 'Your wallet' : 'Add it to your wallet', note: 'See which lounges and perks you can use on each trip.' },
    { href: '/lounges', icon: 'luggage', title: 'Lounges', note: 'Which lounges your cards open.' },
  ];

  return (
    <Screen>
      <Link href="/rewards">
        <ThemedText type="small" themeColor="textSecondary">
          ← Rewards
        </ThemedText>
      </Link>
      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <CardTile card={card} width={width < 520 ? 150 : 200} held={mine} />
        <View style={{ gap: 4, flexShrink: 1, flexGrow: 1, flexBasis: 220 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Credit card · {card.issuer}
          </ThemedText>
          <ThemedText type="title" style={brandStyles.name}>
            {card.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{g.fee}</ThemedText>
        </View>
      </View>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          Card guide · Checked {g.checked}
          {mine ? ' · In your wallet' : ''}
        </ThemedText>
        <Pressable onPress={() => Linking.openURL(g.site)} accessibilityRole="link">
          <ThemedText type="small" style={{ color: Accent }}>
            {card.issuer} card page ↗
          </ThemedText>
        </Pressable>
      </View>

      <ArticleColumns
        intro={
          <View style={{ gap: Spacing.three }}>
            <Callout kind="tip" label="Best for" title="" text={g.bestFor} />
            <Compare good={{ title: 'Why people like it', items: g.pros }} poor={{ title: 'Watch out for', items: g.cons }} />
          </View>
        }
        glance={glance}
        sections={sections}
        end={
          <>
            <ToolsEnd items={tools} />
            <ThemedText type="small" themeColor="textSecondary">
              Checked {g.checked}. Fees, credits and earning change, so check {card.issuer}&apos;s page before you apply.
            </ThemedText>
          </>
        }
      />
      <CitySection title="More card guides">
        <CardGuideTiles guides={CARD_GUIDES.filter((o) => o.id !== g.id)} />
      </CitySection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4, marginTop: -Spacing.one },
});
