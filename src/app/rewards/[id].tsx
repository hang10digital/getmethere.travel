import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { brandStyles, LinkPill, LoyaltyBox, PillRow, PlainPill, QuietLinks } from '@/components/brand-ui';
import { CitySection } from '@/components/city-ui';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen } from '@/components/ui';
import { CardTile, MarkLogo, StatusBadge } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo } from '@/lib/airline-guide';
import { brandOfProgram, hotelBrandHref } from '@/lib/hotel-brands';
import { cardsOf, fullName, partnerOf, rewardsById, rewardsMark, transfersInto, type RewardsProgram } from '@/lib/rewards';
import { centsLabel, pointValue } from '@/lib/points';
import { selectMyWallet, useStore } from '@/lib/store';
import { currenciesOf, statusIn, type Wallet } from '@/lib/wallet';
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

      <ThemedText style={brandStyles.summary}>{r.summary}</ThemedText>

      <Yours r={r} wallet={wallet} />

      <ValueLine r={r} />

      <CitySection title="How you earn">
        <Bullets lines={r.earn} />
      </CitySection>

      {r.tiers?.length ? (
        <CitySection title="Status" note={r.tiersNote}>
          <Grid minWidth={320} max={2} rowGap={Spacing.three}>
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
        </CitySection>
      ) : null}

      <Transfers r={r} />

      <CitySection title="Good uses">
        <Bullets lines={r.uses} />
      </CitySection>

      {r.goodToKnow.length ? (
        <CitySection title="Good to know">
          <Bullets lines={r.goodToKnow} />
        </CitySection>
      ) : null}

      <Related r={r} />

      <View style={{ gap: 4 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Checked {r.checked} against {r.by}&apos;s own pages. Programs change often, so check the details before you book or move points.
        </ThemedText>
        <Pressable onPress={() => Linking.openURL(r.site)} accessibilityRole="link">
          <ThemedText type="small" style={{ color: Accent }}>
            {fullName(r)} website →
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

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

/** Our value for a point here, with a way into the calculators for this program. */
function ValueLine({ r }: { r: RewardsProgram }) {
  const cents = pointValue(r.id);
  if (cents === undefined) return null;
  return (
    <View style={styles.value}>
      <ThemedText>
        {`We value ${r.unit === 'Miles' || r.unit === 'Avios' ? r.unit : r.unit.toLowerCase()} here at about `}
        <ThemedText style={{ fontWeight: '700' }}>{centsLabel(cents)}</ThemedText>
        {' each, used well.'}
      </ThemedText>
      <Link href={{ pathname: '/rewards/tools', params: { program: r.id } }}>
        <ThemedText type="small" style={{ color: Accent }}>
          Is your award worth it? →
        </ThemedText>
      </Link>
    </View>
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
      <CitySection title="Where points go" note={r.transfersNote}>
        <PillRow>
          {ours.map((t) => {
            const p = partnerOf(t.to);
            return <LinkPill key={t.to} href={p.href as Href} label={`${p.name} · ${t.ratio}`} accent />;
          })}
          {rest.map((t) => (
            <PlainPill key={t.to} label={`${t.to} · ${t.ratio}`} />
          ))}
        </PillRow>
      </CitySection>
    );
  }
  const into = transfersInto(r.id);
  if (!into.length) return null;
  return (
    <CitySection title="Moving points in" note="Card points that move to this program, and at what rate.">
      <PillRow>
        {into.map((t) => (
          <LinkPill key={t.from.id} href={`/rewards/${t.from.id}` as Href} label={`${fullName(t.from)} · ${t.ratio}`} accent />
        ))}
      </PillRow>
    </CitySection>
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
  links.push({ href: '/rewards/awards', label: 'Points deals' });
  links.push({ href: '/wallet', label: 'Your wallet' });
  return <QuietLinks links={links} />;
}

function Bullets({ lines }: { lines: string[] }) {
  return (
    <View style={{ gap: Spacing.two, maxWidth: 760 }}>
      {lines.map((l) => (
        <View key={l} style={styles.bullet}>
          <ThemedText themeColor="textSecondary">·</ThemedText>
          <ThemedText style={{ flex: 1, lineHeight: 24 }}>{l}</ThemedText>
        </View>
      ))}
    </View>
  );
}

const KIND_LABEL = { airline: 'Airline program', hotel: 'Hotel program', card: 'Credit card points' } as const;

const styles = StyleSheet.create({
  cards: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  tier: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  bullet: { flexDirection: 'row', gap: Spacing.two },
  value: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: Spacing.three, rowGap: 4 },
});
