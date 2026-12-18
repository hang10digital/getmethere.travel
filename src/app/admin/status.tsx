import { useState } from 'react';
import { View } from 'react-native';

import { Action, AdminNav, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadStatus, type StatusCheck } from '@/lib/admin-tools';
import { CLIENTS_ON_TRIPS, PRO_VISIBLE } from '@/lib/pro-flag';
import { loadSiteSettings, setSiteSetting, useSiteSetting } from '@/lib/site-settings';

const GOOD = '#1F9D6B';
const BAD = '#D93F3F';

/**
 * Admin → Status: what's switched on (keys in Vercel, Supabase settings) and what's left before launch, plus
 * the site-wide switches. Keys are only checked for being set; the page never shows a value.
 */
export default function AdminStatus() {
  const [data, setData] = useState<{ checks: StatusCheck[]; manual: string[] } | null>(null);
  const [version, setVersion] = useState(0);
  const { error, loading } = useLoad(() => Promise.all([loadStatus().then(setData), loadSiteSettings(true)]), `status:${version}`);
  const ticks = useSiteSetting('launch_ticks');
  const [saveError, setSaveError] = useState<string | null>(null);

  const isOk = (c: StatusCheck) => (c.ok === null ? !!ticks?.[c.id] : c.ok);
  const checks = data?.checks ?? [];
  const groups = [...new Set(checks.map((c) => c.group))];
  const done = checks.filter(isOk).length;

  const tick = async (id: string, on: boolean) => {
    setSaveError(null);
    const next = { ...(ticks ?? {}) };
    if (on) next[id] = new Date().toISOString();
    else delete next[id];
    try {
      await setSiteSetting('launch_ticks', next);
    } catch (e) {
      setSaveError((e as Error).message);
    }
  };

  return (
    <Screen>
      <AdminNav
        title="Status"
        intro="What's switched on and what's still to do. Green items work now; red ones say where to fix them. Things no tool can check have a Done tick for you."
      />
      <ErrorText message={error ?? saveError} />
      <StatGrid>
        <Stat label="Ready" value={`${done} of ${checks.length || '–'}`} note={loading ? 'Checking…' : undefined} />
        <Stat label="To do" value={checks.length ? checks.length - done : '–'} />
      </StatGrid>
      <View style={{ flexDirection: 'row' }}>
        <Action label="Check again" tone="accent" onPress={() => setVersion((v) => v + 1)} />
      </View>

      <Switches />

      {groups.map((g) => (
        <Card key={g} style={{ gap: Spacing.three }}>
          <ThemedText type="smallBold">{g}</ThemedText>
          {checks
            .filter((c) => c.group === g)
            .map((c) => (
              <CheckRow key={c.id} check={c} ok={isOk(c)} manualDone={c.ok === null ? ticks?.[c.id] : undefined} onTick={c.ok === null ? (on) => tick(c.id, on) : undefined} />
            ))}
        </Card>
      ))}
    </Screen>
  );
}

function CheckRow({ check: c, ok, manualDone, onTick }: { check: StatusCheck; ok: boolean; manualDone?: string; onTick?: (on: boolean) => void }) {
  const theme = useTheme();
  const color = ok ? GOOD : c.ok === null ? theme.textSecondary : BAD;
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' }}>
      <ThemedText style={{ color, fontWeight: '700', width: 18, textAlign: 'center' }}>{ok ? '✓' : c.ok === null ? '○' : '✕'}</ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemedText type="smallBold">{c.label}</ThemedText>
          {c.ok === null && !onTick ? <Tag label="Can't check" /> : null}
          {c.ok === null && onTick ? <Tag label={manualDone ? 'Ticked by hand' : 'Check by hand'} /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {c.detail}
        </ThemedText>
        {!ok && c.fix ? (
          <ThemedText type="small" selectable>
            How: {c.fix}
          </ThemedText>
        ) : null}
      </View>
      {onTick ? <Action label={manualDone ? 'Undo' : 'Done'} tone={manualDone ? undefined : 'accent'} onPress={() => onTick(!manualDone)} /> : null}
    </View>
  );
}

/** Site-wide switches: change them here and every visitor gets the new setting on their next page load. */
function Switches() {
  const pro = useSiteSetting('pro_visible');
  const clients = useSiteSetting('clients_on_trips');
  const [error, setError] = useState<string | null>(null);
  const change = (key: 'pro_visible' | 'clients_on_trips', on: boolean) => {
    setError(null);
    setSiteSetting(key, on).catch((e: Error) => setError(e.message));
  };
  const rows: { key: 'pro_visible' | 'clients_on_trips'; label: string; detail: string; on: boolean; def: boolean }[] = [
    {
      key: 'pro_visible',
      label: 'Professional plan',
      detail: 'Shows the Professional plan, /pro, the planner directory and their help articles to everyone. Off: only people already on the plan see them.',
      on: pro,
      def: PRO_VISIBLE,
    },
    {
      key: 'clients_on_trips',
      label: 'Clients tab on trips',
      detail: 'The Clients tab on trip pages for trip owners. The clients feature itself (/clients, client links) works either way.',
      on: clients,
      def: CLIENTS_ON_TRIPS,
    },
  ];
  return (
    <Card style={{ gap: Spacing.three }}>
      <ThemedText type="smallBold">Switches</ThemedText>
      {rows.map((r) => (
        <View key={r.key} style={{ flexDirection: 'row', gap: Spacing.three, alignItems: 'center', flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 240, gap: 2 }}>
            <ThemedText type="smallBold">{r.label}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {r.detail} Starts {r.def ? 'on' : 'off'}.
            </ThemedText>
          </View>
          <Segmented<'on' | 'off'>
            small
            options={[
              { value: 'off', label: 'Off' },
              { value: 'on', label: 'On' },
            ]}
            value={r.on ? 'on' : 'off'}
            onChange={(v) => change(r.key, v === 'on')}
            accessibilityLabel={r.label}
          />
        </View>
      ))}
      <ErrorText message={error} />
    </Card>
  );
}
