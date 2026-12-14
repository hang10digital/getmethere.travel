import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { compact, KpiTile, PeriodBars, SectionHead, TileRow } from '@/components/admin-dashboard-ui';
import { AdminNav, BarList } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { formatDate, loadDashboard, type Dashboard } from '@/lib/admin';
import { dayString, parseDay, RANGES, rangeFor, type RangeId } from '@/lib/admin-ranges';
import { PLANS } from '@/lib/plans';

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 1000) / 10}%` : '0%');

/**
 * Admin overview: how the business is doing over a chosen date range, each number against the period
 * before. Sample and seed accounts are left out unless switched on. Content totals and "most loved"
 * live on the Engagement tab.
 */
export default function AdminOverview() {
  const [range, setRange] = useState<RangeId>('30d');
  const [samples, setSamples] = useState(false);
  const [from, setFrom] = useState(() => dayString(new Date(Date.now() - 30 * 86_400_000)));
  const [to, setTo] = useState(() => dayString(new Date()));
  const [applied, setApplied] = useState<{ from: Date; to: Date } | null>(null);
  // Fixed when the range is picked, so the numbers don't drift while the page is open.
  const [now, setNow] = useState(() => new Date());
  const [data, setData] = useState<Dashboard | null>(null);

  const r = rangeFor(range, now, applied ?? undefined);
  const key = `${r.start.toISOString()}|${r.end.toISOString()}|${samples}`;
  const { loading, error } = useLoad(() => loadDashboard(r, samples).then(setData), key);

  const pick = (id: RangeId) => {
    setRange(id);
    setNow(new Date());
  };
  const customFrom = parseDay(from);
  const customTo = parseDay(to);
  const customOk = !!customFrom && !!customTo && customTo >= customFrom;

  const c = data?.current;
  const p = data?.previous;
  const paid = data ? PLANS.filter((x) => x.id !== 'free').reduce((n, x) => n + (data.plans[x.id] ?? 0), 0) : 0;
  const listRevenue = data ? PLANS.reduce((n, x) => n + x.pricePerYear * (data.plans[x.id] ?? 0), 0) : 0;
  const rangeText =
    range === 'today'
      ? `Today since midnight`
      : `${formatDate(r.start.toISOString())} – ${formatDate(new Date(r.end.getTime() - 1).toISOString())}`;
  const series = (k: 'signups' | 'active' | 'trips' | 'clicks') => (data?.series ?? []).map((s) => ({ at: s.at, value: s[k] }));
  const per = data ? { hour: 'hour', day: 'day', week: 'week', month: 'month' }[data.bucket] : 'day';

  return (
    <Screen>
      <AdminNav title="Overview" intro="How the business is doing. Every number is for the range you pick, compared with the period before it." />

      {/* Filters: one row, scoping everything below. */}
      <View style={{ gap: Spacing.two }}>
        <Row>
          <Segmented options={RANGES.map((x) => ({ value: x.id, label: x.label }))} value={range} onChange={pick} accessibilityLabel="Date range" />
          <View style={{ flex: 1 }} />
          <Chip
            label={`${samples ? '✓ ' : ''}Include sample accounts${data?.sample_accounts ? ` (${data.sample_accounts})` : ''}`}
            selected={samples}
            onPress={() => setSamples(!samples)}
          />
        </Row>
        {range === 'custom' ? (
          <View style={styles.custom}>
            <View style={styles.dateField}>
              <Field label="From" value={from} onChangeText={setFrom} placeholder="2026-11-01" autoCapitalize="none" maxLength={10} />
            </View>
            <View style={styles.dateField}>
              <Field label="To" value={to} onChangeText={setTo} placeholder="2026-11-30" autoCapitalize="none" maxLength={10} />
            </View>
            <Button
              label="Apply"
              disabled={!customOk}
              onPress={() => {
                if (!customFrom || !customTo) return;
                setApplied({ from: customFrom, to: customTo });
                setNow(new Date());
              }}
            />
          </View>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {rangeText} · {r.compare}
          {samples ? '' : ' · sample accounts left out'}
        </ThemedText>
      </View>

      <ErrorText message={error} />

      {data && c && p ? (
        <View style={{ gap: Spacing.three, opacity: loading ? 0.5 : 1 }}>
          {/* Users */}
          <TileRow>
            <KpiTile big label="Total users" value={c.total_users} prev={p.total_users} compare={r.compare} />
            <KpiTile big label="New signups" value={c.new_users} prev={p.new_users} compare={r.compare} />
            <KpiTile
              big
              label="Active users"
              value={c.active_users}
              prev={p.active_users}
              compare={r.compare}
              note={`${compact(c.returning_users)} returning · ${compact(c.active_users - c.returning_users)} new`}
            />
            <KpiTile big label="Paid users" value={paid} note={`${pct(paid, data.users_now)} of users are on a paid plan`} />
          </TileRow>

          <SectionHead title="Active users" note={`Counted from when people have the app open, at the end of the range.`} />
          <TileRow>
            <KpiTile label="Daily (DAU)" value={c.dau} prev={p.dau} compare="vs period before" note="Last 24 hours" />
            <KpiTile label="Weekly (WAU)" value={c.wau} prev={p.wau} compare="vs period before" note="Last 7 days" />
            <KpiTile label="Monthly (MAU)" value={c.mau} prev={p.mau} compare="vs period before" note="Last 30 days" />
            <KpiTile
              label="Stickiness"
              value={pct(c.dau, c.mau)}
              note={`DAU ÷ MAU · was ${pct(p.dau, p.mau)}`}
            />
          </TileRow>

          <View style={styles.charts}>
            <Card style={styles.chart}>
              <PeriodBars
                title="New signups"
                summary={`${c.new_users.toLocaleString()} · was ${p.new_users.toLocaleString()}`}
                data={series('signups')}
                bucket={data.bucket}
              />
            </Card>
            <Card style={styles.chart}>
              <PeriodBars
                title={`Active users per ${per}`}
                summary={`${c.active_users.toLocaleString()} in the range · was ${p.active_users.toLocaleString()}`}
                data={series('active')}
                bucket={data.bucket}
              />
            </Card>
            <Card style={styles.chart}>
              <PeriodBars
                title="Trips created"
                summary={`${c.trips.toLocaleString()} · was ${p.trips.toLocaleString()}`}
                data={series('trips')}
                bucket={data.bucket}
              />
            </Card>
            <Card style={styles.chart}>
              <PeriodBars
                title="Booking link taps"
                summary={`${c.clicks.toLocaleString()} · was ${p.clicks.toLocaleString()}`}
                data={series('clicks')}
                bucket={data.bucket}
                empty={data.clicks_since ? undefined : 'Counting starts once business-dashboard.sql is live'}
              />
            </Card>
          </View>

          {/* Plans and money */}
          <SectionHead
            title="Plans and revenue"
            note="No payments are connected yet, so there is no real revenue to show. Plan counts are live; the yearly figure is plan count × list price."
          />
          <View style={styles.charts}>
            <Card style={styles.chart}>
              <View style={styles.cardHead}>
                <ThemedText type="smallBold">Users by plan</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {data.users_now.toLocaleString()} users now
                </ThemedText>
              </View>
              <BarList
                rows={PLANS.map((x) => ({
                  label: x.name,
                  note: x.pricePerYear ? `$${x.pricePerYear}/yr · ${pct(data.plans[x.id] ?? 0, data.users_now)}` : pct(data.plans[x.id] ?? 0, data.users_now),
                  value: data.plans[x.id] ?? 0,
                }))}
              />
            </Card>
            <View style={[styles.chart, { gap: Spacing.three }]}>
              <TileRow>
                <KpiTile label="Yearly at list price" value={`$${compact(listRevenue)}`} note={`$${compact(Math.round(listRevenue / 12))} a month · estimate`} />
                <KpiTile label="Conversion" value={pct(paid, data.users_now)} note={`${paid.toLocaleString()} paid of ${data.users_now.toLocaleString()}`} />
              </TileRow>
              <TileRow>
                <KpiTile label="Upgrades" value={c.upgrades} prev={p.upgrades} compare={r.compare} note={trackingNote(data.plans_since)} />
                <KpiTile label="Cancellations" value={c.cancellations} prev={p.cancellations} compare={r.compare} downIsGood note={trackingNote(data.plans_since)} />
              </TileRow>
            </View>
          </View>

          {/* Trips and engagement */}
          <SectionHead title="Trips and engagement" note="Made in the range." />
          <TileRow>
            <KpiTile label="Trips created" value={c.trips} prev={p.trips} compare={r.compare} note={`by ${compact(c.trip_creators)} people`} />
            <KpiTile label="Public trips" value={c.public_trips} prev={p.public_trips} compare={r.compare} note={`${pct(c.public_trips, c.trips)} of new trips`} />
            <KpiTile label="Trips copied" value={c.copies} prev={p.copies} compare={r.compare} />
          </TileRow>
          <TileRow>
            <KpiTile label="Saves" value={c.saves} prev={p.saves} compare={r.compare} note="Trips and places" />
            <KpiTile label="Votes" value={c.votes} prev={p.votes} compare={r.compare} note="Places, lounges, neighbourhoods" />
            <KpiTile label="Trip comments" value={c.comments} prev={p.comments} compare={r.compare} />
          </TileRow>

          <View style={styles.charts}>
            <Card style={styles.chart}>
              <View style={styles.cardHead}>
                <ThemedText type="smallBold">Booking taps by partner</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {c.clicks.toLocaleString()} in the range
                </ThemedText>
              </View>
              {data.top_brands.length ? (
                <BarList rows={data.top_brands.map((b) => ({ label: b.brand, value: b.clicks }))} />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  {data.clicks_since
                    ? 'No booking taps in this range.'
                    : 'Booking taps are counted from when business-dashboard.sql runs. Commissions themselves show in Travelpayouts.'}
                </ThemedText>
              )}
            </Card>
            <Card style={styles.chart}>
              <View style={styles.cardHead}>
                <ThemedText type="smallBold">Top destinations</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Public trips made in the range
                </ThemedText>
              </View>
              {data.top_cities.length ? (
                <BarList rows={data.top_cities.map((t) => ({ label: t.city, value: t.trips }))} />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No public trips in this range.
                </ThemedText>
              )}
            </Card>
          </View>

          {/* Support */}
          <SectionHead title="Support" />
          <TileRow>
            <KpiTile label="Open tickets" value={data.open_tickets} note="Right now" />
            <KpiTile label="New tickets" value={c.tickets} prev={p.tickets} compare={r.compare} downIsGood />
            <KpiTile label="Suspended accounts" value={data.suspended} note="Right now" />
          </TileRow>
          <Link href="/admin/support">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Go to support ›
            </ThemedText>
          </Link>

          <ThemedText type="small" themeColor="textSecondary">
            {data.tracking_since
              ? `Activity history goes back to ${formatDate(data.tracking_since)}. Before this dashboard went live, active users are worked out from what people did (signups, sign-ins, trips, saves, votes, comments); since then every visit counts.`
              : ''}
          </ThemedText>
        </View>
      ) : null}
    </Screen>
  );
}

const trackingNote = (since: string | null) => (since ? `Tracked since ${formatDate(since)}` : 'None recorded yet');

const styles = StyleSheet.create({
  custom: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three, flexWrap: 'wrap' },
  dateField: { width: 160 },
  charts: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  chart: { flexGrow: 1, flexShrink: 1, flexBasis: 420, minWidth: 0 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' },
});
