import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Action, AdminNav, ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago } from '@/lib/admin';
import {
  kindLabel,
  lagMeaning,
  loadRecentImports,
  loadReliability,
  loadReliabilityEvents,
  mins,
  type AdminImport,
  type Area,
  type ReliabilityEvent,
  type ReliabilitySummary,
} from '@/lib/reliability';

const GOOD = '#1F9D6B';
const BAD = '#D93F3F';
const RANGES = [
  { value: '1', label: '24 hours' },
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
] as const;
const AREAS = [
  { value: 'all', label: 'Everything' },
  { value: 'flight', label: 'Flight alerts' },
  { value: 'email', label: 'Forwarded emails' },
  { value: 'run', label: 'Check runs' },
] as const;

/**
 * Admin → Reliability: are flight-day alerts on time and are forwarded booking emails read right? Every alert,
 * failed status check, email read, retry and traveller report is logged by the server (reliability.sql); this page
 * counts them up, lists the problems and shows every forwarded email.
 */
export default function AdminReliability() {
  const [days, setDays] = useState<(typeof RANGES)[number]['value']>('7');
  const [area, setArea] = useState<(typeof AREAS)[number]['value']>('all');
  const [problems, setProblems] = useState(true);
  const [version, setVersion] = useState(0);
  const [sum, setSum] = useState<ReliabilitySummary | null>(null);
  /** Minutes since the flight check run last ran, worked out when the page loaded. */
  const [runAge, setRunAge] = useState<number | null>(null);
  const [events, setEvents] = useState<ReliabilityEvent[]>([]);
  const [imports, setImports] = useState<AdminImport[]>([]);
  const { error, loading } = useLoad(
    () =>
      Promise.all([
        loadReliability(Number(days)).then((r) => {
          setSum(r);
          setRunAge(r.lastFlightRun ? (Date.now() - Date.parse(r.lastFlightRun)) / 60000 : null);
        }),
        loadReliabilityEvents(area === 'all' ? null : (area as Area), problems).then(setEvents),
        loadRecentImports().then(setImports),
      ]),
    `reliability:${days}:${area}:${problems}:${version}`,
  );

  const kinds = sum?.kinds ?? [];
  const flight = kinds.filter((k) => k.area === 'flight' && (k.kind.startsWith('alert_') || k.kind === 'checkin' || k.kind === 'leave'));
  const alerts = flight.reduce((n, k) => n + k.total, 0);
  const lateAlerts = flight.reduce((n, k) => n + k.problems, 0);
  const emailKinds = kinds.filter((k) => k.area === 'email');
  const read = emailKinds.find((k) => k.kind === 'read')?.total ?? 0;
  const emailProblems = emailKinds.reduce((n, k) => n + k.problems, 0);
  const runOk = runAge !== null && runAge < 15;

  return (
    <Screen>
      <AdminNav
        title="Reliability"
        intro="Are flight alerts on time and are forwarded booking emails read right? Late or missed alerts, failed reads, retries and traveller reports all show here."
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' }}>
        <Segmented options={RANGES.map((r) => ({ ...r }))} value={days} onChange={setDays} accessibilityLabel="Time range" small />
        <Action label="Check again" tone="accent" onPress={() => setVersion((v) => v + 1)} />
      </View>
      <ErrorText message={error} />

      <StatGrid>
        <Stat
          label="Flight check run"
          value={runAge === null ? 'Never' : ago(sum?.lastFlightRun)}
          note={runAge === null ? 'Supabase’s scheduler hasn’t called it yet' : runOk ? 'Runs every 5 minutes' : 'Stalled: check the flight-watch job in Supabase'}
        />
        <Stat label="Flights being watched" value={sum ? sum.watching : '–'} />
        <Stat label="Flight alerts sent" value={sum ? alerts : '–'} note={sum ? `${lateAlerts} late` : undefined} />
        <Stat label="Emails read" value={sum ? read : '–'} note={sum ? `${emailProblems} problems${sum.stuck ? `, ${sum.stuck} stuck now` : ''}` : undefined} />
      </StatGrid>
      {runAge !== null && !runOk ? (
        <ThemedText type="small" style={{ color: BAD }}>
          The flight check run last ran {ago(sum?.lastFlightRun)}. Alerts aren’t going out until it runs again.
        </ThemedText>
      ) : null}

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">By kind</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Warning = minutes before take-off people heard. Late = minutes after it happened. A problem is a late alert (under 10 minutes of warning, or over
          30 minutes late), a failed check or read, or a traveller’s report.
        </ThemedText>
        {loading && !sum ? (
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        ) : !kinds.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nothing logged in this time yet.
          </ThemedText>
        ) : null}
        <View>
          {kinds.map((k, i) => {
            const m = lagMeaning(k.kind);
            return (
              <ListRow key={`${k.area}:${k.kind}`} last={i === kinds.length - 1}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="small">
                    <ThemedText type="smallBold">{kindLabel(k.kind)}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {'  '}
                      {k.area === 'flight' ? 'flight' : k.area === 'email' ? 'email' : 'run'}
                    </ThemedText>
                  </ThemedText>
                  {m && k.avgLag !== null ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {m === 'lead' ? `Warning on average ${mins(k.avgLag)}` : `Late on average ${mins(k.avgLag)}, worst ${mins(k.worstLag)}`}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" style={{ minWidth: 90, textAlign: 'right' }}>
                  {k.total}
                  {k.problems ? <ThemedText type="small" style={{ color: BAD }}>{`  ${k.problems} ✕`}</ThemedText> : <ThemedText type="small" style={{ color: GOOD }}>{'  ✓'}</ThemedText>}
                </ThemedText>
              </ListRow>
            );
          })}
        </View>
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">{problems ? 'Problems' : 'Everything logged'}</ThemedText>
        <FilterRow>
          {AREAS.map((a) => (
            <Pill key={a.value} label={a.label} selected={area === a.value} onPress={() => setArea(a.value)} />
          ))}
          <Pill label={problems ? 'Problems only' : 'All rows'} selected={problems} onPress={() => setProblems(!problems)} />
        </FilterRow>
        {!events.length && !loading ? (
          <ThemedText type="small" themeColor="textSecondary">
            {problems ? 'No problems logged. 🎉' : 'Nothing logged yet.'}
          </ThemedText>
        ) : null}
        <View>
          {events.map((e, i) => (
            <EventRow key={e.id} e={e} last={i === events.length - 1} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Forwarded emails</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          The latest 60. Handled = plans the traveller added or skipped. Reported means they told us the read was off.
        </ThemedText>
        <View>
          {imports.map((m, i) => (
            <ListRow key={m.id} last={i === imports.length - 1}>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="small">
                  <ThemedText type="smallBold">{m.subject || '(no subject)'}</ThemedText>
                  {m.user_id ? (
                    <>
                      {' · '}
                      <Link href={`/admin/users/${m.user_id}`}>
                        <ThemedText type="small">{m.user_name || 'Someone'}</ThemedText>
                      </Link>
                    </>
                  ) : null}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {m.plans} plan{m.plans === 1 ? '' : 's'} found · {m.files} file{m.files === 1 ? '' : 's'}
                  {m.plans ? ` · ${m.handled} handled` : ''}
                  {m.credits ? ` · ${m.credits} credits` : ''} · took {Math.max(0, Math.round((Date.parse(m.updated_at) - Date.parse(m.created_at)) / 1000))}s
                  {m.summary ? ` · ${m.summary}` : ''}
                </ThemedText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2, marginLeft: Spacing.two }}>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {m.reported ? <Tag label="Reported" tone="danger" /> : null}
                  <Tag label={m.status.replace('_', ' ')} tone={m.status === 'failed' || m.status === 'processing' ? 'danger' : m.status === 'ready' || m.status === 'done' ? 'accent' : undefined} />
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {ago(m.created_at)}
                </ThemedText>
              </View>
            </ListRow>
          ))}
        </View>
      </Card>
    </Screen>
  );
}

function EventRow({ e, last }: { e: ReliabilityEvent; last: boolean }) {
  const m = lagMeaning(e.kind);
  const lag = e.lag_min === null || !m ? '' : m === 'lead' ? `${mins(e.lag_min)} before take-off` : `${mins(e.lag_min)} late`;
  const flight = e.area === 'flight' && e.ref ? e.ref.split('|').join(' · ') : null;
  const subject = typeof e.detail?.subject === 'string' ? e.detail.subject : null;
  return (
    <ListRow last={last}>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="small">
          <ThemedText type="smallBold" style={{ color: e.ok ? undefined : BAD }}>
            {kindLabel(e.kind)}
          </ThemedText>
          {flight ? `  ${flight}` : subject ? `  “${subject}”` : ''}
          {e.user_id ? (
            <>
              {' · '}
              <Link href={`/admin/users/${e.user_id}`}>
                <ThemedText type="small">{e.user_name || 'Someone'}</ThemedText>
              </Link>
            </>
          ) : null}
        </ThemedText>
        {e.note || lag ? (
          <ThemedText type="small" themeColor="textSecondary">
            {[lag, e.note].filter(Boolean).join(' · ')}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ minWidth: 64, textAlign: 'right', marginLeft: Spacing.two }}>
        {ago(e.at)}
      </ThemedText>
    </ListRow>
  );
}
