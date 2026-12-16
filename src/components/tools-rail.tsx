import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Grid } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shortDate } from '@/lib/card-offers';
import { centsLabel, POINT_VALUES, STATUS_GOALS } from '@/lib/points';
import type { PointsToolSlug } from '@/lib/points-tools';
import { fullName, rewardsById, rewardsHref, rewardsMark, rewardsPrograms } from '@/lib/rewards';
import { SWEET_SPOTS } from '@/lib/sweet-spots';
import { daysLeft, liveBonuses } from '@/lib/transfer-bonuses';

/**
 * The side column of a points tool page: short, live boxes that go with the tool (transfer bonuses on
 * now, what card points are worth, sweet spots, status guides), so the column isn't empty white below
 * At a glance. Under the tool on narrower screens, two to a row.
 */
export function ToolRail({ slug, grid }: { slug: PointsToolSlug; grid?: boolean }) {
  const wide = useWindowDimensions().width >= 1000 && !grid;
  const boxes: ReactNode[] =
    slug === 'status'
      ? [<StatusPrograms key="status" />, <StatusHowTos key="howtos" />]
      : slug === 'point-values'
        ? [<BonusesNow key="bonuses" />, <SweetSpots key="spots" />]
        : slug === 'my-points'
          ? [<BankValues key="values" />, <BonusesNow key="bonuses" />]
          : [<BonusesNow key="bonuses" />, <BankValues key="values" />, <SweetSpots key="spots" />];
  if (wide) return <View style={{ gap: Spacing.four }}>{boxes}</View>;
  return (
    <Grid minWidth={260} max={3} rowGap={Spacing.three}>
      {boxes}
    </Grid>
  );
}

function RailBox({ title, more, children }: { title: string; more?: { href: string; label: string }; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.title}>
        {title}
      </ThemedText>
      <View style={{ gap: Spacing.two }}>{children}</View>
      {more ? (
        <Link href={more.href as Href}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {more.label} →
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}

function Row({ href, logo, title, sub, right }: { href?: string; logo?: ReactNode; title: string; sub?: string; right?: string }) {
  const body = (
    <Pressable style={styles.row} disabled={!href}>
      {logo}
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="small" style={{ fontWeight: '600', lineHeight: 18 }} numberOfLines={2}>
          {title}
        </ThemedText>
        {sub ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={2}>
            {sub}
          </ThemedText>
        ) : null}
      </View>
      {right ? (
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {right}
        </ThemedText>
      ) : null}
    </Pressable>
  );
  return href ? (
    <Link href={href as Href} asChild>
      {body}
    </Link>
  ) : (
    body
  );
}

function BonusesNow() {
  const live = liveBonuses();
  return (
    <RailBox title="Transfer bonuses on now" more={{ href: '/rewards/bonuses', label: live.length ? 'All bonuses' : 'How often they come round' }}>
      {live.length ? (
        live.slice(0, 4).map((b) => {
          const from = rewardsById(b.from);
          const to = rewardsById(b.to);
          const left = daysLeft(b);
          return (
            <Row
              key={`${b.from}-${b.to}`}
              href={to ? rewardsHref(to.id) : undefined}
              logo={from ? <MarkLogo mark={rewardsMark(from)} size={24} /> : null}
              title={`${from?.by ?? b.from} → ${to ? fullName(to) : b.to}`}
              sub={left <= 1 ? 'Ends today or tomorrow' : `Ends ${shortDate(b.ends)} · ${left} days left`}
              right={`+${b.bonus}%`}
            />
          );
        })
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          None right now. Banks run them a few times a year.
        </ThemedText>
      )}
    </RailBox>
  );
}

function BankValues() {
  const banks = rewardsPrograms('card').filter((r) => POINT_VALUES[r.id] !== undefined);
  return (
    <RailBox title="Card points are worth" more={{ href: '/rewards/tools/point-values', label: 'Every program' }}>
      {banks.map((r) => (
        <Row key={r.id} href={rewardsHref(r.id)} logo={<MarkLogo mark={rewardsMark(r)} size={24} />} title={fullName(r)} right={centsLabel(POINT_VALUES[r.id])} />
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
        Our value a point, used well on flights and hotels.
      </ThemedText>
    </RailBox>
  );
}

function SweetSpots() {
  const picks = SWEET_SPOTS.filter((s) => s.kind === 'flight').slice(0, 3);
  return (
    <RailBox title="Sweet spots to try" more={{ href: '/rewards/sweet-spots', label: 'All sweet spots' }}>
      {picks.map((s) => {
        const p = rewardsById(s.program);
        return <Row key={s.id} href="/rewards/sweet-spots" logo={p ? <MarkLogo mark={rewardsMark(p)} size={24} /> : null} title={s.title} sub={`${s.price} · ${p ? fullName(p) : s.program}`} />;
      })}
    </RailBox>
  );
}

function StatusPrograms() {
  const ids = Object.keys(STATUS_GOALS);
  return (
    <RailBox title="Status guides" more={{ href: '/rewards', label: 'All programs' }}>
      {ids.map((id) => {
        const r = rewardsById(id);
        if (!r) return null;
        const tiers = Object.keys(STATUS_GOALS[id].goals);
        return <Row key={id} href={`${rewardsHref(id)}#status`} logo={<MarkLogo mark={rewardsMark(r)} size={24} />} title={fullName(r)} sub={`${tiers[0]} to ${tiers[tiers.length - 1]}`} />;
      })}
    </RailBox>
  );
}

function StatusHowTos() {
  return (
    <RailBox title="Shortcuts to status">
      <Row href="/rewards/learn/status-match" title="Status matches and challenges" sub="Turn status you have into status elsewhere." />
      <Row href="/rewards/learn/status" title="Status, and whether to chase it" sub="What each tier brings, and when it pays." />
      <Row href="/rewards/cards" title="Cards that give status" sub="Hotel Gold with a card, and cards that count toward airline tiers." />
    </RailBox>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  title: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
