import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Action, AdminNav, ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { ago } from '@/lib/admin';
import { loadDataHealth, loadMapPoints, mapPointAction, restoreRecord, runMapCheck, runRecheck, setReportStatus, type DataHealth, type HealthReport, type MapPointRow } from '@/lib/data-health';
import { contentLevels, LEVEL_LABEL, LEVELS, levelOf, type LevelGroup } from '@/lib/content-levels';
import { DONE } from '@/lib/data-done';
import { LOUNGES } from '@/lib/lounges';
import { loadDbLevels, loadPlacePhotoCount, loadPlaceSplit, type PlaceSide, type PlaceSplit } from '@/lib/place-levels';
import { HIDE_UNVERIFIED, KIND_LABEL } from '@/lib/data-trust';
import { hostOf } from '@/lib/source-tiers';

const REPORT_STATUS: Record<HealthReport['status'], { label: string; tone?: 'accent' | 'danger' }> = {
  new: { label: 'Waiting for the re-check' },
  confirmed: { label: 'Confirmed, live on the page', tone: 'accent' },
  not_confirmed: { label: 'Not confirmed', tone: 'danger' },
  noted: { label: 'Noted, record queued' },
  applied: { label: 'Folded into the data', tone: 'accent' },
  dismissed: { label: 'Dismissed' },
};

/**
 * Data health: how sure we are of what the site says. Nothing here needs approving: the weekly re-check
 * confirms or takes down records and applies travellers' fixes on its own. This page shows the totals and
 * the exceptions (fixes no trusted page confirmed, records taken down) in case something looks off.
 */
export default function AdminDataHealth() {
  const theme = useTheme();
  const [data, setData] = useState<DataHealth | null>(null);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const { loading, error: loadError } = useLoad(() => loadDataHealth().then(setData), `data:${round}`);
  const [maps, setMaps] = useState<MapPointRow[]>([]);
  const [mapping, setMapping] = useState(false);
  useLoad(() => loadMapPoints().then(setMaps).catch(() => setMaps([])), `maps:${round}`);
  const [dbLevels, setDbLevels] = useState<LevelGroup[]>([]);
  useLoad(() => loadDbLevels().then(setDbLevels).catch(() => setDbLevels([])), 'db-levels');
  const [placePhotos, setPlacePhotos] = useState<number | null>(null);
  useLoad(() => loadPlacePhotoCount().then(setPlacePhotos).catch(() => setPlacePhotos(null)), 'place-photos');
  const [split, setSplit] = useState<PlaceSplit | null>(null);
  useLoad(() => loadPlaceSplit().then(setSplit).catch(() => setSplit(null)), 'place-split');

  const act = (fn: () => Promise<string | void>) => async () => {
    setError(null);
    setNotice(null);
    try {
      const msg = await fn();
      if (msg) setNotice(msg);
    } catch (e) {
      setError((e as Error).message);
    }
    setRound((n) => n + 1);
  };

  const counts = data?.counts ?? [];
  const total = (k: 'verified' | 'sourced' | 'unverified' | 'removed') => counts.reduce((n, c) => n + Number(c[k] ?? 0), 0);
  const all = total('verified') + total('sourced') + total('unverified');
  const pct = (n: number) => (all ? `${Math.round((n / all) * 100)}%` : '–');
  // Done: verified, and a full guide for kinds with levels (data-done.ts, built with the ledger). Kinds the
  // ledger doesn't hold (places, events, cities) have no levels yet, so verified counts as done there.
  const doneOf = (c: (typeof counts)[number]) => DONE[c.kind]?.done ?? Number(c.verified ?? 0);
  const doneAll = counts.reduce((n, c) => n + doneOf(c), 0);
  // Photo status, apart from content: how many show a photo of that very thing rather than a stock one.
  const photoOf = (kind: string): number | null =>
    kind === 'lounge' ? LOUNGES.filter((l) => l.photo).length : kind === 'place' ? placePhotos : (DONE[kind]?.photo ?? null);
  const exceptions = (data?.reports ?? []).filter((r) => r.status === 'not_confirmed');
  const lastRun = data?.runs[0];
  const levels = [...contentLevels(), ...dbLevels];
  // Level counts sit under their kind in By kind (hotel groups and brands share one row of levels).
  const levelsOf = (kind: string) => levels.find((g) => g.kind === kind);
  const sizes = (c: Partial<Record<string, number>>) =>
    LEVELS.filter((l) => c[l]).map((l) => `${c[l]!.toLocaleString()} ${LEVEL_LABEL[l].toLowerCase()}`).join(' · ');
  const levelLine = (g: LevelGroup) => `${sizes(g.counts)}${g.aim ? `. Aiming for: ${sizes(g.aim)}` : ''}`;
  // Kinds with levels but no row above (cities and neighbourhoods aren't fact records) show them here instead.
  const shownAbove = new Set(counts.map((c) => c.kind));

  return (
    <Screen>
      <AdminNav
        title="Data health"
        intro="Done = verified, and written at the size it deserves (Short, Regular or Full guide). Verified = every fact read on official pages, dated. Sourced = a trusted link, not checked fact by fact. Unverified = no source yet. Photo = pages showing a photo of that very thing, not a stock picture. A daily re-check keeps them current: weekly for bonuses and card offers, monthly for cards, rewards, entry rules and lounges, every 3 months for guides, yearly for news and places."
      />
      <ErrorText message={error ?? loadError} />
      {notice ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {notice}
        </ThemedText>
      ) : null}

      <StatGrid>
        <Stat label="Done" value={doneAll.toLocaleString()} note={`${pct(doneAll)} at the finish line`} />
        <Stat label="Verified" value={total('verified').toLocaleString()} note={pct(total('verified'))} />
        <Stat label="Sourced" value={total('sourced').toLocaleString()} note={pct(total('sourced'))} />
        <Stat label="Unverified" value={total('unverified').toLocaleString()} note={pct(total('unverified'))} />
        <Stat label="Taken down" value={total('removed')} note="Source stopped confirming them" />
        <Stat label="Fixes to look at" value={exceptions.length} note="No trusted page confirmed them" />
      </StatGrid>

      <Card>
        <Row style={{ alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 240, gap: 2 }}>
            <ThemedText type="smallBold">Re-check</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {lastRun
                ? `Last run ${ago(lastRun.started_at)} (${lastRun.run_by}): ${lastRun.checked} checked, ${lastRun.passed} still confirmed, ${lastRun.failed} failed, ${lastRun.removed} taken down, ${lastRun.confirmed} fixes confirmed.`
                : 'Not run yet. It runs by itself every morning.'}
            </ThemedText>
          </View>
          <Action
            label={running ? 'Running…' : 'Run now'}
            tone="accent"
            disabled={running}
            onPress={act(async () => {
              setRunning(true);
              try {
                const r = await runRecheck();
                return `Synced ${r.synced ?? 0} records, checked ${r.checked ?? 0}: ${r.passed ?? 0} confirmed, ${r.failed ?? 0} failed, ${r.removed ?? 0} taken down, ${r.confirmed ?? 0} fixes applied.`;
              } finally {
                setRunning(false);
              }
            })}
          />
        </Row>
      </Card>

      {split ? (
        <Section
          title="Places: big sights vs local"
          note="Big sights are the landmarks, museums, parks and icons that aim for a Regular or Full guide (better known, in 8+ Wikipedias, or a museum). Local places are restaurants, cafés, bars, stays and smaller sights, which aim for Short. Written = verified guide at its size."
        >
          <View>
            <ListRow>
              <ThemedText type="smallBold" style={styles.kindCol}>
                Kind
              </ThemedText>
              {['Places', 'Written', 'Photo', 'Tickets'].map((h) => (
                <ThemedText key={h} type="smallBold" style={styles.numCol}>
                  {h}
                </ThemedText>
              ))}
            </ListRow>
            {(
              [
                ['Big sights', split.big, `Aiming for: ${(split.big.aim?.full ?? 0).toLocaleString()} full guide · ${(split.big.aim?.regular ?? 0).toLocaleString()} regular guide`],
                ['Local places', split.local, 'Aiming for: short guide'],
              ] as [string, PlaceSide, string][]
            ).map(([label, side, aim], i) => {
              const part = (n: number | null) => (n == null ? '–' : `${n.toLocaleString()} (${side.total ? Math.round((n / side.total) * 100) : 0}%)`);
              return (
                <ListRow key={label} last={i === 1}>
                  <View style={[styles.kindCol, { gap: 4 }]}>
                    <ThemedText type="small">{label}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {aim}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" style={styles.numCol}>
                    {side.total.toLocaleString()}
                  </ThemedText>
                  <ThemedText type="small" style={styles.numCol}>
                    {part(side.written)}
                  </ThemedText>
                  <ThemedText type="small" style={styles.numCol}>
                    {part(side.photo)}
                  </ThemedText>
                  <ThemedText type="small" style={styles.numCol} themeColor={side.tickets == null ? 'textSecondary' : undefined}>
                    {part(side.tickets)}
                  </ThemedText>
                </ListRow>
              );
            })}
          </View>
        </Section>
      ) : null}

      <Section title="By kind">
        <View>
          <ListRow>
            <ThemedText type="smallBold" style={styles.kindCol}>
              Kind
            </ThemedText>
            {['Done', 'Photo', 'Verified', 'Sourced', 'Unverified', 'Down', 'Oldest check'].map((h) => (
              <ThemedText key={h} type="smallBold" style={styles.numCol}>
                {h}
              </ThemedText>
            ))}
          </ListRow>
          {counts.map((c, i) => {
            const sum = Number(c.verified) + Number(c.sourced) + Number(c.unverified);
            return (
              <ListRow key={c.kind} last={i === counts.length - 1}>
                <View style={[styles.kindCol, { gap: 4 }]}>
                  <ThemedText type="small">{KIND_LABEL[c.kind] ?? c.kind}</ThemedText>
                  <ConfidenceBar verified={Number(c.verified)} sourced={Number(c.sourced)} total={sum} />
                  {levelsOf(c.kind) ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {levelLine(levelsOf(c.kind)!)}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" style={styles.numCol}>
                  {doneOf(c)}
                  {sum ? <ThemedText type="small" themeColor="textSecondary">{` (${Math.round((doneOf(c) / sum) * 100)}%)`}</ThemedText> : null}
                </ThemedText>
                <ThemedText type="small" style={styles.numCol} themeColor={photoOf(c.kind) == null ? 'textSecondary' : undefined}>
                  {photoOf(c.kind) == null ? '–' : `${photoOf(c.kind)!.toLocaleString()}/${(c.kind === 'lounge' ? LOUNGES.length : sum).toLocaleString()}`}
                </ThemedText>
                <ThemedText type="small" style={styles.numCol}>
                  {c.verified}
                </ThemedText>
                <ThemedText type="small" style={styles.numCol}>
                  {c.sourced}
                </ThemedText>
                <ThemedText type="small" style={styles.numCol}>
                  {c.unverified}
                  {Number(c.unverified) && HIDE_UNVERIFIED[c.kind] ? <ThemedText type="small" themeColor="textSecondary">{' (hidden)'}</ThemedText> : null}
                </ThemedText>
                <ThemedText type="small" style={[styles.numCol, Number(c.removed) ? { color: theme.text } : { color: theme.textSecondary }]}>
                  {c.removed}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.numCol}>
                  {c.oldest ?? '–'}
                </ThemedText>
              </ListRow>
            );
          })}
          {!counts.length && !loading ? (
            <ThemedText type="small" themeColor="textSecondary">
              No records yet: run the re-check once to copy them in.
            </ThemedText>
          ) : null}
        </View>
      </Section>

      <Section title="Travellers’ reports" note="Each one also opened a Support ticket. Confirmed fixes show on the page until they’re folded into the data in the weekly slot.">
        {(data?.reports ?? []).map((r, i, list) => (
          <ListRow key={r.id} last={i === list.length - 1}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.titleRow}>
                {r.page ? (
                  <Link href={r.page as never}>
                    <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                      {r.label}
                    </ThemedText>
                  </Link>
                ) : (
                  <ThemedText type="smallBold">{r.label}</ThemedText>
                )}
                <Tag label={REPORT_STATUS[r.status]?.label ?? r.status} tone={REPORT_STATUS[r.status]?.tone} />
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {`${r.field}${r.value ? ` → “${r.value}”` : ''}${r.source_url ? ` · source ${hostOf(r.source_url)?.host ?? r.source_url}` : ''} · ${ago(r.created_at)}${r.ticket ? ` · ticket #${r.ticket}` : ''}`}
                {r.result_note ? ` · ${r.result_note}` : ''}
                {r.note ? `\n“${r.note}”` : ''}
              </ThemedText>
            </View>
            {r.status === 'confirmed' ? <Action label="Folded in" tone="accent" onPress={act(async () => void (await setReportStatus(r.id, 'applied')))} /> : null}
            {r.status === 'not_confirmed' || r.status === 'noted' || r.status === 'new' ? <Action label="Dismiss" onPress={act(async () => void (await setReportStatus(r.id, 'dismissed')))} /> : null}
          </ListRow>
        ))}
        {!data?.reports.length && !loading ? <Empty text="No reports yet." /> : null}
      </Section>

      <Section title="Taken down or failing" note="Two failed checks in a row take a record off the site. Put one back if its source just moved.">
        {(data?.problems ?? []).map((p, i, list) => (
          <ListRow key={`${p.kind}:${p.key}`} last={i === list.length - 1}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.titleRow}>
                <ThemedText type="smallBold">{p.label}</ThemedText>
                <Tag label={p.status === 'removed' ? 'Taken down' : 'Failed once'} tone="danger" />
                {levelOf(p.kind, p.key) ? <Tag label={LEVEL_LABEL[levelOf(p.kind, p.key)!]} /> : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {`${KIND_LABEL[p.kind] ?? p.kind} · ${p.last_result ?? ''}${p.source_url ? ` · ${hostOf(p.source_url)?.host}` : ''}`}
              </ThemedText>
            </View>
            {p.status === 'removed' ? <Action label="Put back" onPress={act(async () => void (await restoreRecord(p.kind, p.key)))} /> : null}
          </ListRow>
        ))}
        {!data?.problems.length && !loading ? <Empty text="Nothing taken down." /> : null}
      </Section>

      <Section
        title="Next to move up a level"
        note="Listed = only facts with a source. Short, Regular and Full guide = written up, as long as the page needs to be to cover what people look for (checked against the top search results), never padded. Lounges finish at Short; places each aim for their own size (Full for big museums, parks and icons; Regular for museums and better-known sights; Short for cafés, restaurants, stays, tours and lessons). Busiest first."
      >
        <View style={{ gap: Spacing.three }}>
          {levels.map((g) => (
            <View key={g.kind} style={{ gap: 4 }}>
              <ThemedText type="smallBold">{g.label}: next to move up</ThemedText>
              {!shownAbove.has(g.kind as never) ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {`${g.total.toLocaleString()} in all: ${levelLine(g)}`}
                </ThemedText>
              ) : null}
              {g.next.map((n) => (
                <View key={n.key} style={styles.titleRow}>
                  <Link href={n.path as never}>
                    <ThemedText type="small" style={{ color: Accent }}>
                      {n.label}
                    </ThemedText>
                  </Link>
                  <Tag label={LEVEL_LABEL[n.level]} />
                  {n.why ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {n.why}
                    </ThemedText>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </View>
      </Section>

      <Section title="Up next" note="What the re-check looks at next: reported first, then the least sure, then the oldest, once each kind’s interval has passed. Records with no link wait for the Friday weekly slot, where sources are found and the data files updated.">
        {(data?.queue ?? []).map((q, i, list) => (
          <ListRow key={`${q.kind}:${q.key}`} last={i === list.length - 1}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.titleRow}>
                <ThemedText type="small">{q.label}</ThemedText>
                {q.priority ? <Tag label="Reported" tone="accent" /> : null}
                <Tag label={q.confidence} />
                {levelOf(q.kind, q.key) ? <Tag label={LEVEL_LABEL[levelOf(q.kind, q.key)!]} /> : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {`${KIND_LABEL[q.kind] ?? q.kind} · checked ${q.checked_at ?? 'never'}${q.source_url ? ` · ${hostOf(q.source_url)?.host}` : ' · no link'}`}
              </ThemedText>
            </View>
          </ListRow>
        ))}
      </Section>

      <Section
        title="Map points"
        note="Every night the map check places each Explore route's stops, picking the town that fits between its neighbours (a California drive's “Carmel” is Carmel-by-the-Sea, not Indiana). These stops are still far off the line. Ones whose name matched several towns are already off the map."
      >
        <Row style={{ alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', marginBottom: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1, minWidth: 240 }}>
            {`${maps.length} route${maps.length === 1 ? '' : 's'} to look at.`}
          </ThemedText>
          <Action
            label={mapping ? 'Checking…' : 'Check maps now'}
            disabled={mapping}
            onPress={act(async () => {
              setMapping(true);
              try {
                const r = await runMapCheck();
                return `Map check: ${r.checked ?? 0} of ${r.queued ?? 0} routes placed, ${r.flagged ?? 0} with a stop to look at (${r.dropped ?? 0} left off the map)${r.failed ? `, ${r.failed} failed` : ''}.`;
              } finally {
                setMapping(false);
              }
            })}
          />
        </Row>
        {maps.flatMap((m) =>
          m.flags.map((f) => ({ m, f })),
        ).map(({ m, f }, i, list) => (
          <ListRow key={`${m.route_key}:${f.i}`} last={i === list.length - 1}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.titleRow}>
                {m.slug ? (
                  <Link href={`/routes/${m.slug}` as never}>
                    <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                      {m.names.join(' → ')}
                    </ThemedText>
                  </Link>
                ) : (
                  <ThemedText type="smallBold">{m.names.join(' → ')}</ThemedText>
                )}
                <Tag label={f.dropped ? 'Off the map' : 'Far off the line'} tone="danger" />
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {`Stop ${f.i + 1}, ${m.names[f.i]}${f.match || m.labels[f.i] ? ` (matched ${f.match || m.labels[f.i]})` : ''} · ${f.note} · checked ${ago(m.checked_at)}`}
              </ThemedText>
            </View>
            <Action label="It's right" onPress={act(async () => void (await mapPointAction(m.route_key, f.i, 'ok')))} />
            {!f.dropped ? <Action label="Take pin off" onPress={act(async () => void (await mapPointAction(m.route_key, f.i, 'hide')))} /> : null}
          </ListRow>
        ))}
        {!maps.length && !loading ? <Empty text="No map points to look at." /> : null}
      </Section>

      <Section title="Runs">
        {(data?.runs ?? []).map((r, i, list) => (
          <ListRow key={r.id} last={i === list.length - 1}>
            <ThemedText type="small" style={{ flex: 1 }}>
              {`${new Date(r.started_at).toLocaleString()} · ${r.run_by} · ${r.synced} synced · ${r.checked} checked · ${r.passed} confirmed · ${r.failed} failed · ${r.removed} down · ${r.confirmed}/${r.confirmed + r.not_confirmed} fixes confirmed`}
            </ThemedText>
          </ListRow>
        ))}
        {!data?.runs.length && !loading ? <Empty text="No runs yet." /> : null}
      </Section>
    </Screen>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two, marginTop: Spacing.three }}>
      <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
        {title}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
      <View>{children}</View>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {text}
    </ThemedText>
  );
}

/** Verified (dark) then sourced (mid) on a light track: how much of a kind we can back up. */
function ConfidenceBar({ verified, sourced, total }: { verified: number; sourced: number; total: number }) {
  const theme = useTheme();
  if (!total) return null;
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]} accessibilityLabel={`${verified} verified, ${sourced} sourced of ${total}`}>
      <View style={{ width: `${(verified / total) * 100}%`, backgroundColor: Accent }} />
      <View style={{ width: `${(sourced / total) * 100}%`, backgroundColor: Accent, opacity: 0.45 }} />
    </View>
  );
}

/** Full (dark), short (mid) and listed (light) guides on a track; the rest is hidden. */
const styles = StyleSheet.create({
  kindCol: { flex: 2, minWidth: 140 },
  numCol: { flex: 1, minWidth: 64, fontVariant: ['tabular-nums'] },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  bar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', maxWidth: 220 },
});
