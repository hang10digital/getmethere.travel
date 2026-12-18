import { RewardsStats } from '@/components/rewards-look';
import { Link, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackLink } from '@/components/hero-top';
import { ArticleColumns, Callout, Compare, Faq, IconCards, InfoTable, PointList, Rich, ToolsEnd, type ArticleSection, type GlanceFact, type ToolLink } from '@/components/article-ui';
import { brandStyles } from '@/components/brand-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { CardTile } from '@/components/wallet-ui';
import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useHideAskBubble } from '@/lib/ask-bubble';
import { CARD_GUIDES, cardCents, cardGuide, cardName, cardGuideHref, feeDollars, SPEND_TOTAL, yearSum, type CardGuide } from '@/lib/card-guides';
import { isPartnerCard, openApply, PARTNER_NOTE } from '@/lib/card-links';
import { CARD_READS, CARDS_READ, cardSources } from '@/lib/card-reads';
import { currentOffer, endsSoon, offerValue, shortDate, type CardOffer } from '@/lib/card-offers';
import { articleLd, usePageMeta } from '@/lib/page-meta';
import { centsLabel, dollars, pointsLabel, pointValue } from '@/lib/points';
import { fullName, rewardsById, rewardsHref } from '@/lib/rewards';
import { selectMyWallet, useStore } from '@/lib/store';
import { CARDS, type CardProduct } from '@/lib/wallet';
import { SomethingWrong } from '@/components/something-wrong';

/** "2026-12-18" → "December 18, 2026". */
const readDayOf = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/**
 * A single card's guide (/rewards/cards/<wallet card id>): the card, its welcome offer and an Apply
 * button up top, then our take, the offer, what it earns, a sample year, the fee against its credits,
 * perks, how to use it well, how it compares and questions. On phones the Apply button also rides in
 * a bar along the bottom.
 */
export default function CardGuideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = cardGuide(id);
  const card = CARDS.find((c) => c.id === id);
  usePageMeta(
    g && card
      ? {
          title: `${cardName(card)} review and guide`,
          description: g.bestFor,
          jsonLd: articleLd({ title: `${cardName(card)} review and guide`, description: g.bestFor, path: `/rewards/cards/${g.id}`, section: 'Travel credit cards' }),
        }
      : null,
  );
  if (!g || !card) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t have a guide to that card yet.</ThemedText>
        <Link href="/rewards/cards">
          <ThemedText style={{ color: Accent }}>See all card guides →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <CardPage key={g.id} g={g} card={card} />;
}

const issuerShort = (card: CardProduct) => (card.issuer === 'American Express' ? 'Amex' : card.issuer === 'Bank of America' ? 'Bank of America' : card.issuer);

function CardPage({ g, card }: { g: CardGuide; card: CardProduct }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 700;
  const wallet = useStore(selectMyWallet);
  const mine = !!wallet?.cards.includes(g.id);
  const program = rewardsById(g.program);
  const cents = cardCents(g, pointValue(g.program));
  const unit = program?.unit.toLowerCase() ?? 'points';
  const offer = currentOffer(g.id);
  const partner = isPartnerCard(g.id);
  const year = yearSum(g, cents);
  const fee = feeDollars(g);
  const applyLabel = `Apply on ${issuerShort(card)}’s site`;
  const apply = () => openApply(g.id, g.site);
  const read = CARD_READS[g.id] ? readDayOf(CARDS_READ) : undefined;
  const checked = read ?? g.checked;
  const sources = cardSources(g.id, g.site, card.issuer);

  const glance: GlanceFact[] = [
    { icon: 'wallet', label: 'Yearly fee', value: g.fee },
    ...(offer ? [{ icon: 'tag' as const, label: 'Welcome offer', value: `${offer.upTo ? 'Up to ' : ''}${offer.bonus}` }] : []),
    { icon: 'up', label: 'Top earning', value: `${g.earn[0].rate}: ${g.earn[0].on}` },
    ...(program ? [{ icon: 'copy' as const, label: 'Earns', value: fullName(program) }] : []),
    ...(cents !== undefined ? [{ icon: 'sliders' as const, label: 'Our value', value: `About ${centsLabel(cents)} a ${unit === 'miles' ? 'mile' : 'point'}` }] : []),
    { icon: 'check', label: read ? 'Read' : 'Checked', value: checked },
  ];

  const sections: ArticleSection[] = [
    {
      id: 'our-take',
      heading: 'Our take',
      body: (
        <View style={{ gap: Spacing.three }}>
          {g.review.map((p, i) => (
            <Rich key={i} text={p} />
          ))}
        </View>
      ),
    },
    {
      id: 'welcome-offer',
      heading: 'Welcome offer',
      body: (
        <View style={{ gap: Spacing.three }}>
          {offer ? <OfferBox offer={offer} cents={cents} onApply={apply} applyLabel={applyLabel} partner={partner} /> : null}
          <Callout
            kind="tip"
            title={offer ? 'Before you apply' : 'Check the current offer'}
            text={`${offer ? '' : `Welcome offers change every few weeks. Look at ${card.issuer}’s own page for today’s offer. `}Only apply if you can meet the spending with what you’d buy anyway, and pay the card off in full each month: interest wipes out any points you earn. Issuers limit who can get a welcome offer again, so check the terms.`}
          />
        </View>
      ),
    },
    {
      id: 'earning',
      heading: 'What it earns',
      body: (
        <InfoTable
          head={['Earn', 'On']}
          rows={g.earn.map((e) => [`**${e.rate}**`, e.on])}
          note={cents !== undefined ? `Each ${unit === 'miles' ? 'mile' : 'point'} is worth about ${centsLabel(cents)} used well, by our estimate.${g.cents !== undefined && program?.kind === 'card' ? ` Paired with a card that unlocks transfers, they’re worth more.` : ''}` : undefined}
        />
      ),
    },
    {
      id: 'a-year',
      heading: 'A year with this card',
      body: (
        <View style={{ gap: Spacing.three }}>
          <Rich text={`What ${dollars(SPEND_TOTAL)} of ordinary spending earns on this card alone. ${g.kind === 'airline' ? 'Flights means flights with its own airline.' : g.kind === 'hotel' ? 'Hotels means stays with its own hotel group.' : 'Flights and hotels are booked direct.'}`} />
          <InfoTable
            head={['Spending', 'A year', 'Rate', unit === 'miles' ? 'Miles' : 'Points']}
            rows={[...year.rows.map((r) => [r.label, dollars(r.spend), `${r.rate}x`, pointsLabel(r.points)]), ['**Total**', `**${dollars(SPEND_TOTAL)}**`, '', `**${pointsLabel(year.points)}**`]]}
            note={g.ratesNote}
          />
          {year.value !== undefined ? (
            <Callout
              kind="note"
              title={`About ${dollars(year.value)} a year in ${unit}, ${fee ? `${dollars(year.value - fee)} after the ${dollars(fee)} fee` : 'with no fee'}`}
              text="That’s before credits, free nights and the welcome offer, which can add far more. It’s a sum to compare cards on the same footing, not a promise."
            />
          ) : null}
        </View>
      ),
    },
    {
      id: 'fee-and-credits',
      heading: g.credits.length ? 'The fee, and what offsets it' : 'The fee',
      body: (
        <View style={{ gap: Spacing.three }}>
          {g.credits.length ? <InfoTable head={['Credit', 'What you get']} rows={g.credits.map((c) => [`**${c.title}**`, c.text])} /> : null}
          <Callout kind="note" title="Is the fee worth it?" text={g.worth} />
        </View>
      ),
    },
    { id: 'perks', heading: 'Lounges, partners and perks', body: <IconCards items={g.perks} /> },
    { id: 'use-well', heading: 'How to get the most from it', body: <PointList items={g.useWell} icon="lightbulb" /> },
    {
      id: 'compare',
      heading: 'How it compares',
      body: (
        <View style={{ gap: Spacing.two }}>
          {g.vs.map((v) => (
            <VsRow key={v.id} id={v.id} text={v.text} />
          ))}
          <Link href="/rewards/cards" asChild>
            <Pressable accessibilityRole="link">
              <ThemedText type="small" style={{ color: Accent }}>
                Compare all {CARD_GUIDES.length} cards side by side →
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      ),
    },
    { id: 'faq', heading: 'Questions', body: <Faq items={g.faq} /> },
  ];

  const tools: ToolLink[] = [
    ...(program ? [{ href: rewardsHref(program.id), icon: 'globe' as const, title: `${fullName(program)} guide`, note: 'Transfer partners, how to book and the good uses.' }] : []),
    { href: `/rewards/tools?program=${g.program}`, icon: 'sliders', title: 'Is it worth it?', note: 'Check what your points get you on an award.' },
    { href: '/settings/wallet', icon: 'wallet', title: mine ? 'Your wallet' : 'Add it to your wallet', note: 'See which lounges and perks you can use on each trip.' },
    { href: '/rewards/cards', icon: 'copy', title: 'Compare cards', note: 'Every card we cover, by fee, earning and offer.' },
  ];

  return (
    <Screen overlay={phone ? <ApplyBar name={card.name} offer={offer} label="Apply" onApply={apply} /> : undefined}>
      <BackLink parent={{ label: 'Cards', href: '/rewards/cards' }} title={card.name} />
      <View style={[brandStyles.hero, { backgroundColor: theme.backgroundElement }]}>
        <CardTile card={card} width={width < 520 ? 150 : 260} held={mine} />
        <View style={{ gap: 6, flexShrink: 1, flexGrow: 1, flexBasis: 240 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Credit card · {card.issuer}
          </ThemedText>
          <ThemedText {...heading(1)} type="title" style={brandStyles.name}>
            {card.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{g.fee}</ThemedText>
          <RewardsStats kind="card" id={g.id} />
        </View>
        <View style={{ gap: Spacing.two, flexShrink: 1, flexGrow: 1, flexBasis: 260, maxWidth: phone ? undefined : 380, marginLeft: phone ? 0 : 'auto' }}>
          {offer ? (
            <View style={[styles.offerPill, { backgroundColor: AccentTint }]}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {offer.upTo ? 'Up to ' : ''}
                {offer.bonus}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {offer.spend}
              </ThemedText>
            </View>
          ) : null}
          <View style={styles.heroButtons}>
            <Button label={`${applyLabel} ↗`} onPress={apply} />
          </View>
          {partner ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {PARTNER_NOTE}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          Card guide · {read ? 'Read' : 'Checked'} {checked}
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
            {sources.length ? (
              <View style={{ gap: Spacing.one }}>
                <ThemedText type="smallBold">Sources (read {checked})</ThemedText>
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
              {read ? `Every fact here was read on the pages listed above on ${read}, ${card.issuer}’s own first; anything we couldn’t confirm was left out.` : `Checked ${g.checked}.`} Fees, credits, earning and offers change, so check {card.issuer}&apos;s page before you apply. We write our guides the same way whether or not a card pays us.
            </ThemedText>
          </>
        }
      />
      <CitySection title="More card guides" more={{ href: '/rewards/cards', label: 'Compare all cards' }}>
        <CardGuideTiles guides={CARD_GUIDES.filter((o) => o.id !== g.id && (o.kind === g.kind || o.program === g.program)).slice(0, 6)} />
      </CitySection>
      {phone ? <View style={{ height: 72 }} /> : null}
      <SomethingWrong record={{ kind: 'card', key: g.id, label: card.name }} />
    </Screen>
  );
}

/** The welcome offer in a box: the bonus, what it takes, what it's worth to us and when we checked. */
function OfferBox({ offer, cents, onApply, applyLabel, partner }: { offer: CardOffer; cents: number | undefined; onApply: () => void; applyLabel: string; partner: boolean }) {
  const theme = useTheme();
  const worth = offerValue(offer, cents);
  const soon = endsSoon(offer);
  return (
    <View style={[styles.offerBox, { borderColor: Accent, backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary" style={{ textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 12 }}>
        Welcome offer{offer.upTo ? ' · up to' : ''}
      </ThemedText>
      <ThemedText type="subtitle">{offer.bonus}</ThemedText>
      <ThemedText>{offer.spend.charAt(0).toUpperCase() + offer.spend.slice(1)}.</ThemedText>
      {offer.extra ? <ThemedText themeColor="textSecondary">{offer.extra}</ThemedText> : null}
      {worth ? <ThemedText themeColor="textSecondary">Worth about {dollars(worth)} by our value{/\+/.test(offer.bonus) ? ', before the free night' : ''}.</ThemedText> : null}
      {offer.upTo ? <ThemedText type="small" themeColor="textSecondary">The issuer shows you your own offer before you apply; it can be lower.</ThemedText> : null}
      <View style={styles.offerFoot}>
        <Button label={`${applyLabel} ↗`} onPress={onApply} />
        <ThemedText type="small" themeColor="textSecondary">
          Checked {shortDate(offer.checked)}
          {offer.ends ? ` · Ends ${shortDate(offer.ends)}` : ''}
          {soon !== null ? ` (${soon === 0 ? 'today' : `${soon} day${soon === 1 ? '' : 's'} left`})` : ''}
        </ThemedText>
      </View>
      {partner ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {PARTNER_NOTE}
        </ThemedText>
      ) : null}
    </View>
  );
}

function VsRow({ id, text }: { id: string; text: string }) {
  const theme = useTheme();
  const card = CARDS.find((c) => c.id === id);
  const g = cardGuide(id);
  if (!card || !g) return null;
  return (
    <Link href={cardGuideHref(id)} asChild>
      <Pressable style={StyleSheet.flatten([styles.vs, { borderColor: theme.backgroundSelected }])}>
        <CardTile card={card} width={84} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="smallBold">
            vs {cardName(card)} · {g.fee}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {text}
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

/** Phones: the Apply button in a bar along the bottom, with the offer beside it. */
function ApplyBar({ name, offer, label, onApply }: { name: string; offer: CardOffer | null; label: string; onApply: () => void }) {
  const theme = useTheme();
  useHideAskBubble();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderColor: theme.backgroundSelected, paddingBottom: Spacing.three + insets.bottom }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
          {offer ? `${offer.upTo ? 'Up to ' : ''}${offer.bonus}` : 'Check the current offer'}
        </ThemedText>
      </View>
      <Pressable onPress={onApply} accessibilityRole="link" style={({ pressed }) => [styles.barButton, pressed && { opacity: 0.85 }]}>
        <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 15 }}>
          {label} ↗
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: 4, marginTop: -Spacing.one },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  offerPill: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2, marginTop: Spacing.one },
  offerBox: { borderWidth: 1.5, borderRadius: 16, padding: Spacing.four, gap: Spacing.one },
  offerFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, marginTop: Spacing.two },
  vs: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
    boxShadow: '0 -4px 16px rgba(0,0,0,0.08)',
  } as object,
  barButton: { backgroundColor: Accent, borderRadius: Radius.button, paddingVertical: 12, paddingHorizontal: Spacing.four },
});
