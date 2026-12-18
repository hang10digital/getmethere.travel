import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { MONTH_ORDER } from '@/lib/explore';
import {
  ALERT_CABINS,
  alertDetails,
  alertRoute,
  checkAlertNow,
  createAlert,
  deleteAlert,
  EMPTY_ALERT,
  updateAlert,
  useAlerts,
  type AlertKind,
  type FareAlert,
  type NewAlert,
} from '@/lib/fare-alerts';
import { useAlertsAccess, useDealAlertLimit } from '@/lib/plan-gates';
import { programLabel } from '@/lib/points-deals';
import { rewardsPrograms } from '@/lib/rewards';
import { selectCurrentUser, useStore } from '@/lib/store';
import { askToJoin } from '@/lib/join-prompt';

import { LineIcon } from './line-icon';
import { PlaceField } from './place-field';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Row, Segmented } from './ui';
import { AlertsUpsell } from './upgrade-card';

const POINT_CAPS = [30000, 60000, 90000, 120000];
const PRICE_CAPS = [300, 600, 1000, 2000];
const k = (n: number) => `${n / 1000}k`;
const short = (m: string) => m.slice(0, 3);

/** The next 12 months, starting with this one. */
function comingMonths(): string[] {
  const now = new Date().getMonth();
  return MONTH_ORDER.map((_, i) => MONTH_ORDER[(now + i) % 12]);
}

/**
 * "🔔 Create alert": opens the alert sheet filled in from the search on screen. Fare deal alerts work on every
 * plan (Free 1, Traveller 5, Explorer 25, Jetsetter+ 100); points alerts need Jetsetter. Others see the upsell; signed-out people sign in.
 */
export function CreateAlertButton({ start, label = 'Create alert', iconOnly }: { start: NewAlert; label?: string; /** Just a round bell (on a filter line, where room is short). */ iconOnly?: boolean }) {
  const user = useStore(selectCurrentUser);
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const press = () => (user ? setOpen(true) : askToJoin({ reason: 'alert', resume: () => setOpen(true) }));
  const a11y = start.kind === 'points' ? 'Create a points alert for this search' : 'Create a fare alert for this search';
  if (iconOnly)
    return (
      <>
        <Pressable
          onPress={press}
          accessibilityRole="button"
          accessibilityLabel={a11y}
          {...({ title: label } as object)}
          style={[styles.bell, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <LineIcon name="bell" color={theme.text} size={16} />
        </Pressable>
        {open ? <AlertSheet start={start} onClose={() => setOpen(false)} /> : null}
      </>
    );
  return (
    <>
      <Button
        label={label}
        icon="🔔"
        variant="secondary"
        size="sm"
        onPress={press}
        accessibilityLabel={a11y}
      />
      {open ? <AlertSheet start={start} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** Create a new alert (from `start`) or change one (`editing`). */
export function AlertSheet({ start, editing, onClose }: { start: NewAlert; editing?: FareAlert; onClose: () => void }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const [a, setA] = useState<NewAlert>(start);
  const kindAccess = useAlertsAccess(a.kind);
  // Fare deal alerts: Free gets 1 and Traveller 5; past that, the Explorer upsell.
  const dealLimit = useDealAlertLimit();
  const { alerts: mine } = useAlerts();
  const dealsUsed = (mine ?? []).filter((x) => x.kind === 'cash' && x.id !== editing?.id).length;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const access = kindAccess && a.kind === 'cash' && !editing && !saved && dealsUsed >= dealLimit ? false : kindAccess;
  const patch = (p: Partial<NewAlert>) => setA((x) => ({ ...x, ...p }));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const points = a.kind === 'points';

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      if (editing) await updateAlert(editing.id, a);
      else await createAlert(a);
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.wrap} pointerEvents="box-none">
        <ScrollView style={[styles.sheet, { backgroundColor: theme.background }, edge]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={{ gap: 2, flex: 1 }}>
              <ThemedText type="subtitle" style={{ fontSize: 24 }}>
                {editing ? 'Change alert' : points ? 'Points alert' : 'Fare alert'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {points ? 'Hear when award seats like these open up.' : 'Hear when cash fares like these drop.'}
              </ThemedText>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <ThemedText themeColor="textSecondary" style={{ fontSize: 22 }}>
                ✕
              </ThemedText>
            </Pressable>
          </View>

          {access === false ? (
            <>
              {editing ? null : (
                <Segmented
                  accessibilityLabel="Alert type"
                  value={a.kind}
                  onChange={(kind: AlertKind) => patch({ kind })}
                  options={[
                    { value: 'points', label: 'Points seats' },
                    { value: 'cash', label: 'Cash fares' },
                  ]}
                />
              )}
              <AlertsUpsell kind={a.kind} used={a.kind === 'cash' ? dealsUsed : undefined} />
            </>
          ) : saved ? (
            <View style={[styles.box, { backgroundColor: AccentTint }]}>
              <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
                {editing ? 'Alert updated' : 'Alert saved'}
              </ThemedText>
              <ThemedText type="small">{`${alertRoute(a)} · ${alertDetails(a, programLabel)}`}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {points
                  ? 'Points alerts start sending as soon as live award seat data is switched on. Yours is saved and ready.'
                  : 'We’re checking fares for it now, then every morning. Matches show up in your 🔔' + (a.email !== false ? ' and by email.' : '.')}
              </ThemedText>
              <Row>
                <Button label="Done" onPress={onClose} size="sm" />
                <Button
                  label="See all alerts"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    onClose();
                    router.push('/alerts');
                  }}
                />
              </Row>
            </View>
          ) : (
            <>
              {editing ? null : (
                <Segmented
                  accessibilityLabel="Alert type"
                  value={a.kind}
                  onChange={(kind: AlertKind) => patch({ kind })}
                  options={[
                    { value: 'points', label: 'Points seats' },
                    { value: 'cash', label: 'Cash fares' },
                  ]}
                />
              )}
              <View style={styles.fields}>
                <PlaceField label="From" value={a.from} onChange={(from) => patch({ from })} placeholder="City or airport" />
                <PlaceField label="To" value={a.to} onChange={(to) => patch({ to })} placeholder="City, country or region" continents />
              </View>

              <Part title="Cabin" note="None picked = any cabin">
                {ALERT_CABINS.map((c) => (
                  <Chip key={c} label={c} selected={a.cabins.includes(c)} onPress={() => patch({ cabins: toggle(a.cabins, c) })} />
                ))}
              </Part>

              {points ? (
                <>
                  <Part title="Most points, one way">
                    <Chip label="Any" selected={!a.maxPoints} onPress={() => patch({ maxPoints: null })} />
                    {POINT_CAPS.map((n) => (
                      <Chip key={n} label={`Up to ${k(n)}`} selected={a.maxPoints === n} onPress={() => patch({ maxPoints: n })} />
                    ))}
                  </Part>
                  <Part title="Programs" note="None picked = any program">
                    <Chip label="Ones I can book" selected={a.mine} onPress={() => patch({ mine: !a.mine, programs: [] })} />
                    {rewardsPrograms('airline').map((r) => (
                      <Chip key={r.id} label={r.name} selected={!a.mine && a.programs.includes(r.id)} onPress={() => patch({ mine: false, programs: toggle(a.programs, r.id) })} />
                    ))}
                  </Part>
                </>
              ) : (
                <Part title="Most you'd pay">
                  <Chip label="Any good deal" selected={!a.maxPrice} onPress={() => patch({ maxPrice: null })} />
                  {PRICE_CAPS.map((n) => (
                    <Chip key={n} label={`Under $${n.toLocaleString('en-US')}`} selected={a.maxPrice === n} onPress={() => patch({ maxPrice: n })} />
                  ))}
                </Part>
              )}

              <Part title="When" note="None picked = any time">
                {comingMonths().map((m) => (
                  <Chip key={m} label={short(m)} selected={a.months.includes(m)} onPress={() => patch({ months: toggle(a.months, m) })} />
                ))}
              </Part>

              <View style={styles.twoUp}>
                <Part title="Stops">
                  <Chip label="Nonstop only" selected={a.nonstop} onPress={() => patch({ nonstop: !a.nonstop })} />
                </Part>
                <Part title="Seats together">
                  <Segmented
                    accessibilityLabel="Seats together"
                    value={String(a.seats)}
                    onChange={(v) => patch({ seats: Number(v) })}
                    options={['1', '2', '3', '4'].map((v) => ({ value: v, label: v }))}
                  />
                </Part>
              </View>

              <Part title="How to tell you">
                <Chip label="🔔 In the app" selected onPress={() => {}} />
                <Chip label="✉️ Email me too" selected={a.email !== false} onPress={() => patch({ email: a.email === false })} />
              </Part>
              <ThemedText type="small" themeColor="textSecondary">
                {points
                  ? 'Points alerts start sending once live award seat data is on. Save it now and it’s ready.'
                  : 'We check fares every morning and tell you about new ones once, unless the price drops again.'}
              </ThemedText>
              <ErrorText message={error} />
              <Row style={{ justifyContent: 'flex-end' }}>
                <Button label="Cancel" variant="tertiary" onPress={onClose} />
                <Button label={editing ? 'Save changes' : 'Save alert'} onPress={save} disabled={busy || access === null} />
              </Row>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Part({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'baseline' }}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

/** One saved alert on the Alerts page: what it watches, Pause, Change, Delete. */
export function AlertRow({ alert: a }: { alert: FareAlert }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'check' | 'test' | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const run = (f: () => Promise<void>) => f().catch((e: Error) => setError(e.message));
  const check = async (test: boolean) => {
    setBusy(test ? 'test' : 'check');
    setError(null);
    setSaid(null);
    try {
      const r = await checkAlertNow(a.id, test);
      setSaid(
        test
          ? `Test sent to your 🔔${r.emailed ? ' and email' : ''}.`
          : r.sent
            ? `${r.sent} new fare${r.sent > 1 ? 's' : ''}: see your 🔔${r.emailed ? ' and email' : ''}.`
            : r.recent
              ? 'Checked a moment ago.'
              : r.matches
                ? 'No new fares since we last told you.'
                : null,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  // The result and the "checked Dec 16 · 🔔 only" tail sit on two lines so neither breaks mid-phrase.
  const checked = a.lastCheckedAt ? `Checked ${new Date(a.lastCheckedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '';
  const status = a.paused
    ? 'Paused'
    : a.checkNote
      ? a.checkNote.replace(/\.$/, '')
      : a.kind === 'points'
        ? 'Waiting for live award seat data'
        : 'Checking every morning';
  const via = a.paused ? '' : a.email ? '🔔 + email' : '🔔 only';
  const tail = [checked, via].filter(Boolean).join(' · ');
  return (
    <View style={[styles.row, narrow && styles.rowFlat, { borderColor: theme.backgroundSelected, opacity: a.paused ? 0.65 : 1 }]}>
      {narrow ? null : <ThemedText style={{ fontSize: 22 }}>{a.kind === 'points' ? '💳' : '🏷️'}</ThemedText>}
      <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
        <ThemedText type="smallBold">{`${narrow ? (a.kind === 'points' ? '💳  ' : '🏷️  ') : ''}${alertRoute(a)}`}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {alertDetails(a, programLabel)}
        </ThemedText>
        <ThemedText
          type="small"
          style={{ color: a.paused || a.kind === 'points' ? undefined : Accent, fontSize: 12 }}
          themeColor={a.paused || a.kind === 'points' ? 'textSecondary' : undefined}>
          {status}
        </ThemedText>
        {tail ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {tail}
          </ThemedText>
        ) : null}
        {said ? (
          <ThemedText type="small" style={{ fontSize: 12 }}>
            {said}
          </ThemedText>
        ) : null}
        <ErrorText message={error} />
      </View>
      {/* Actions on their own full-width line: text actions left, edit/delete as icons right (no buttons running off phones). */}
      <View style={styles.actions}>
        <Row style={{ flexWrap: 'wrap', columnGap: Spacing.two, rowGap: 0, flexShrink: 1 }}>
          {a.kind === 'cash' && !a.paused ? (
            <TextAction label={busy === 'check' ? 'Checking…' : 'Check now'} color={Accent} disabled={!!busy} onPress={() => void check(false)} />
          ) : null}
          <TextAction label={busy === 'test' ? 'Sending…' : 'Send test'} color={theme.background === '#ffffff' ? '#1d6fe0' : '#7ab4ff'} disabled={!!busy} onPress={() => void check(true)} />
        </Row>
        <Row style={{ gap: Spacing.one }}>
          <RowIcon icon={a.paused ? 'play' : 'pause'} label={a.paused ? 'Resume alert' : 'Pause alert'} color={a.paused ? Accent : '#d98a00'} onPress={() => run(() => updateAlert(a.id, { paused: !a.paused }))} />
          <RowIcon icon="pencil" label="Change alert" color={theme.text} onPress={() => setEditing(true)} />
          <RowIcon icon="trash" label="Delete alert" color="#d92d20" onPress={() => run(() => deleteAlert(a.id))} />
        </Row>
      </View>
      {editing ? <AlertSheet start={a} editing={a} onClose={() => setEditing(false)} /> : null}
    </View>
  );
}

function TextAction({ label, color, disabled, onPress }: { label: string; color: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={6} style={({ pressed }) => ({ paddingVertical: 8, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
      <ThemedText type="smallBold" style={{ color, fontWeight: '700' }} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function RowIcon({ icon, label, color, onPress }: { icon: 'pencil' | 'trash' | 'pause' | 'play'; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      // @ts-expect-error title is a web-only prop that react-native-web passes to the DOM
      title={label}
      hitSlop={4}
      style={({ pressed }) => [styles.rowIcon, { opacity: pressed ? 0.6 : 1 }]}>
      <LineIcon name={icon} color={color} size={17} />
    </Pressable>
  );
}

export { EMPTY_ALERT };

const styles = StyleSheet.create({
  bell: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 140, maxHeight: '92%', flexGrow: 0, borderRadius: 20 },
  content: { padding: Spacing.four, gap: Spacing.four },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  box: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, zIndex: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  twoUp: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.five },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, rowGap: Spacing.one, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
  actions: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  // Phones: no box per alert inside the card, just a line above each one.
  rowFlat: { borderWidth: 0, borderTopWidth: 1, borderRadius: 0, paddingHorizontal: 0, paddingVertical: Spacing.two },
  rowIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
