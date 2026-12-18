/**
 * Live flight status on an opened flight plan (and the Today card): "On time · Gate B12 · Terminal 2" or
 * "Delayed 45 min · now 9:50 AM", from the travel-day check run (api/flight-watch.ts). Shows only around travel day,
 * for people on the trip. Plus "Your rights": what you may be owed when it's late or cancelled (flight-rights.ts).
 */
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Accent, Danger, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { airlineCodeOf } from '@/lib/airlines';
import { useTripFlightStatus } from '@/lib/flight-alerts';
import { ClaimServices } from '@/components/partner-links';
import { CLAIM_STEPS, claimLink, flightRights, RULES_CHECKED } from '@/lib/flight-rights';
import { fmtMins, statusLine, watchKey, type FlightLive } from '@/lib/flight-status';
import { journey, type Segment } from '@/lib/flight-times';
import { supabase } from '@/lib/supabase';
import { formatTime } from '@/lib/prefs';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Button } from './ui';

const AMBER = '#B7791F';
const HOUR = 3_600_000;

/** The flights of a plan worth live status now: leaving within a day and a bit, or landed in the last 12 hours. */
function nearSegments(item: ItineraryItem, now = Date.now()): Segment[] {
  if (item.category !== 'travel' || item.subtype !== 'flight') return [];
  const j = journey(item);
  if (!j) return [];
  return j.segments.filter((s) => s.flightNumber && s.fromAirport && s.day && s.departs !== null && s.departs < now + 30 * HOUR && (s.arrives ?? s.departs + 3 * HOUR) > now - 12 * HOUR);
}

/** Demo mode (no database): a made-up delay on the day, so the status line and rights sheet can be seen. */
function demoLive(s: Segment): FlightLive | null {
  if (!s.time || s.departs === null) return null;
  const [h, m] = s.time.split(':').map(Number);
  const later = h * 60 + m + 75;
  const hm = `${String(Math.floor(later / 60) % 24).padStart(2, '0')}:${String(later % 60).padStart(2, '0')}`;
  return { state: 'scheduled', raw: 'Delayed', depGate: 'B12', depTerminal: 'B', delay: 75, schedDepLocal: s.time, revDepLocal: hm, at: new Date(s.departs - 6 * HOUR).toISOString() };
}

const showRightsFor = (live: FlightLive) => live.state === 'cancelled' || live.state === 'diverted' || (live.delay ?? 0) >= 60 || (live.arrDelay ?? 0) >= 120;

const keyOf = (s: Segment) => watchKey(s.flightNumber!, s.day!, s.fromAirport!.code);

/** Status lines for an opened flight plan. Nothing when it's not near travel day or nothing's known yet. */
export function FlightLiveStatus({ item, compact, rightsLink }: { item: ItineraryItem; compact?: boolean; rightsLink?: boolean }) {
  const segs = nearSegments(item);
  const status = useTripFlightStatus(item.tripId, segs.length > 0);
  const [rights, setRights] = useState<{ seg: Segment; live: FlightLive | null } | null>(null);
  const link = rightsLink && !item.details.flightTbd ? <RightsLink item={item} /> : null;
  if (!segs.length) return link;
  const rows = segs.map((s) => ({ seg: s, live: (supabase ? status?.get(keyOf(s)) : demoLive(s)) ?? null })).filter((r) => r.live && !r.live.notFound);
  if (!rows.length) return link;
  const hasButton = rows.some(({ live }) => showRightsFor(live!));
  return (
    <View style={{ gap: Spacing.one }}>
      {rows.map(({ seg, live }) => (
        <LiveRow key={keyOf(seg)} seg={seg} live={live!} many={segs.length > 1} compact={compact} onRights={() => setRights({ seg, live })} />
      ))}
      {hasButton ? null : link}
      {rights ? <RightsSheet seg={rights.seg} live={rights.live} airline={item.details.airline} onClose={() => setRights(null)} /> : null}
    </View>
  );
}

function LiveRow({ seg, live, many, compact, onRights }: { seg: Segment; live: FlightLive; many: boolean; compact?: boolean; onRights: () => void }) {
  const theme = useTheme();
  const [opened] = useState(() => Date.now());
  const line = statusLine(live);
  if (!line) return null;
  const color = line.tone === 'bad' ? Danger : line.tone === 'warn' ? AMBER : Accent;
  const bits: string[] = [];
  if (live.state !== 'departed' && live.state !== 'landed' && live.state !== 'cancelled') {
    if (live.depGate) bits.push(`Gate ${live.depGate}`);
    if (live.depTerminal) bits.push(`Terminal ${live.depTerminal}`);
    if (live.delay && live.delay >= 15 && live.revDepLocal) bits.push(`now leaves ${formatTime(live.revDepLocal)}${live.schedDepLocal ? ` (was ${formatTime(live.schedDepLocal)})` : ''}`);
  } else if (live.state === 'departed' && live.revArrLocal) {
    bits.push(`lands about ${formatTime(live.revArrLocal)}`);
  } else if (live.state === 'landed') {
    if (live.belt) bits.push(`Bags at belt ${live.belt}`);
    if (live.arrGate) bits.push(`Gate ${live.arrGate}`);
  }
  const showRights = showRightsFor(live);
  const checked = Math.max(0, Math.round((opened - Date.parse(live.at)) / 60000));
  return (
    <View style={[styles.live, { borderColor: color + '55', backgroundColor: color + '12' }]} accessibilityLabel={`Live status: ${line.text}. ${bits.join(', ')}`}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="small">
          <ThemedText type="smallBold" style={{ color }}>
            {many ? `${seg.flightNumber} · ` : ''}
            {line.text}
          </ThemedText>
          {bits.length ? <ThemedText type="small">{` · ${bits.join(' · ')}`}</ThemedText> : null}
        </ThemedText>
        {compact ? null : (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Live from the airline · checked {checked < 1 ? 'just now' : checked < 60 ? `${checked} min ago` : `${Math.round(checked / 60)}h ago`}
          </ThemedText>
        )}
      </View>
      {showRights ? (
        <Pressable onPress={onRights} hitSlop={8} accessibilityRole="button" style={[styles.rightsBtn, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText type="smallBold" style={{ fontSize: 13 }}>
            Your rights
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/** "Delayed or cancelled? What you may be owed" link for any flight plan with a number, opening the rights sheet. */
export function RightsLink({ item }: { item: ItineraryItem }) {
  const [open, setOpen] = useState(false);
  const j = item.category === 'travel' && item.subtype === 'flight' ? journey(item) : null;
  const seg = j?.segments[0];
  if (!seg?.fromAirport || !j) return null;
  const last = j.segments[j.segments.length - 1];
  const whole: Segment = { ...seg, toAirport: last.toAirport, to: last.to };
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }} onPress={() => setOpen(true)} accessibilityRole="link">
        Delayed or cancelled? <ThemedText type="small" style={{ fontSize: 13, color: Accent }}>What you may be owed</ThemedText>
      </ThemedText>
      {open ? <RightsSheet seg={whole} live={null} airline={item.details.airline} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export function RightsSheet({ seg, live, airline, onClose }: { seg: Segment; live: FlightLive | null; airline?: string; onClose: () => void }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const code = airlineCodeOf(seg.airline ?? airline, seg.flightNumber);
  const late = live?.arrDelay ?? live?.delay;
  const rules = flightRights({ from: seg.fromAirport?.code, to: seg.toAirport?.code, airlineCode: code, arrivalDelay: late, cancelled: live?.state === 'cancelled' });
  const claim = claimLink(code);
  const open = (url: string) => (url.startsWith('/') ? (onClose(), router.push(url as never)) : void Linking.openURL(url));
  const route = `${seg.fromAirport?.code ?? seg.from} → ${seg.toAirport?.code ?? seg.to}`;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.wrap} pointerEvents="box-none">
        <ScrollView style={[styles.sheet, { backgroundColor: theme.background }, edge]} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={{ gap: 2, flex: 1 }}>
              <ThemedText type="subtitle" style={{ fontSize: 24 }}>
                Your rights
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[seg.flightNumber, route].filter(Boolean).join(' · ')}
                {live?.state === 'cancelled' ? ' · cancelled' : late && late >= 15 ? ` · ${fmtMins(late)} late` : ''}
              </ThemedText>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <ThemedText themeColor="textSecondary" style={{ fontSize: 22 }}>
                ✕
              </ThemedText>
            </Pressable>
          </View>

          {rules.length ? (
            rules.map((r) => (
              <View key={r.key} style={[styles.rule, { borderColor: r.qualifies ? Accent + '66' : theme.backgroundSelected }]}>
                <View style={styles.ruleHead}>
                  <ThemedText type="smallBold" style={{ fontSize: 16, flex: 1 }}>
                    {r.title}
                  </ThemedText>
                  {r.amount ? (
                    <ThemedText type="smallBold" style={{ fontSize: 16, color: r.qualifies ? Accent : undefined }}>
                      {r.qualifies ? '' : 'up to '}
                      {r.amount}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small">{r.summary}</ThemedText>
                {r.points.map((p) => (
                  <ThemedText key={p} type="small" themeColor="textSecondary">
                    • {p}
                  </ThemedText>
                ))}
                <ThemedText type="small" style={{ color: Accent }} onPress={() => open(r.link.url)} accessibilityRole="link">
                  {r.link.label} ↗
                </ThemedText>
              </View>
            ))
          ) : (
            <ThemedText type="small">
              The EU, UK and US rules don’t cover this route, but many countries have their own (Canada, Brazil, India, Turkey…), and airlines often rebook or refund anyway. Ask at the desk and on the airline’s website.
            </ThemedText>
          )}

          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              How to claim
            </ThemedText>
            {CLAIM_STEPS.map((s, i) => (
              <ThemedText key={s} type="small">
                {i + 1}. {s}
              </ThemedText>
            ))}
          </View>
          {claim ? <Button label={claim.label} onPress={() => open(claim.url)} /> : null}
          {rules.length ? <ClaimServices source="claims" /> : null}
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            A plain guide, not legal advice. Rules checked {RULES_CHECKED}; the airline and the official pages have the final word.
          </ThemedText>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  dot: { width: 8, height: 8, borderRadius: 4, alignSelf: 'flex-start', marginTop: 7 },
  rightsBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 140, maxHeight: '92%', flexGrow: 0, borderRadius: 20 },
  content: { padding: Spacing.four, gap: Spacing.three },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rule: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  ruleHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
});
