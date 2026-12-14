import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type ClientInput, type LinkStatus, loadClients, type PlannerClient, saveClient } from '@/lib/pro';

import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field, Row } from './ui';

const TONES: Record<LinkStatus['key'], { bg: string; fg: string }> = {
  approved: { bg: Accent, fg: '#ffffff' },
  seen: { bg: AccentTint, fg: '#0B5D52' },
  sent: { bg: '#FFF4DB', fg: '#7A5200' },
  new: { bg: 'transparent', fg: '' },
  off: { bg: 'transparent', fg: '' },
};

/** "Not sent yet" → "Sent" → "Seen" → "Approved", as a small pill. */
export function StatusPill({ status, small }: { status: LinkStatus; small?: boolean }) {
  const theme = useTheme();
  const tone = TONES[status.key];
  const quiet = status.key === 'new' || status.key === 'off';
  return (
    <View
      style={[
        styles.pill,
        small && styles.pillSmall,
        { backgroundColor: tone.bg, borderWidth: quiet ? 1 : 0, borderColor: theme.backgroundSelected },
      ]}>
      <ThemedText type="small" style={{ color: quiet ? theme.textSecondary : tone.fg, fontWeight: '700', fontSize: small ? 11 : 12 }}>
        {status.key === 'approved' ? '✓ ' : ''}
        {status.label}
      </ThemedText>
    </View>
  );
}

/** The client's details: name (needed), email, phone and a private note. */
export function ClientForm({
  initial,
  onSaved,
  onCancel,
  compact,
}: {
  initial?: PlannerClient;
  onSaved: (c: PlannerClient) => void;
  onCancel?: () => void;
  /** Just name and email (adding someone on the fly). */
  compact?: boolean;
}) {
  const [draft, setDraft] = useState<ClientInput>({ name: initial?.name ?? '', email: initial?.email, phone: initial?.phone, note: initial?.note });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof ClientInput) => (v: string) => setDraft({ ...draft, [k]: v });
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      onSaved(await saveClient(draft, initial?.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.formRow}>
        <View style={styles.formCell}>
          <Field label="Name" value={draft.name} onChangeText={set('name')} maxLength={80} placeholder="The Garcia family" autoFocus={!initial} />
        </View>
        <View style={styles.formCell}>
          <Field label="Email" value={draft.email ?? ''} onChangeText={set('email')} maxLength={200} placeholder="maria@example.com" keyboardType="email-address" autoCapitalize="none" />
        </View>
      </View>
      {compact ? null : (
        <>
          <View style={styles.formRow}>
            <View style={styles.formCell}>
              <Field label="Phone" value={draft.phone ?? ''} onChangeText={set('phone')} maxLength={40} placeholder="Optional" keyboardType="phone-pad" />
            </View>
          </View>
          <Field
            label="Notes (only you see these)"
            value={draft.note ?? ''}
            onChangeText={set('note')}
            maxLength={1000}
            multiline
            placeholder="Likes boutique hotels, vegetarian, travels with two kids..."
          />
        </>
      )}
      <Row>
        <Button label={busy ? 'Saving...' : initial ? 'Save' : 'Add client'} disabled={busy || !draft.name.trim()} onPress={() => void save()} />
        {onCancel ? <Button label="Cancel" variant="secondary" onPress={onCancel} /> : null}
      </Row>
      <ErrorText message={error} />
    </View>
  );
}

/**
 * Who a trip is for: the planner's clients as chips (with search once there are many), or a new one.
 * `value` is a client id; picking the picked one again clears it.
 */
export function ClientPicker({ value, onChange }: { value?: string; onChange: (client: PlannerClient | null) => void }) {
  const [clients, setClients] = useState<PlannerClient[] | null>(null);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadClients()
      .then(setClients)
      .catch((e: Error) => {
        setClients([]);
        setError(e.message);
      });
  }, []);
  if (!clients) return null;
  const q = query.trim().toLowerCase();
  const many = clients.length > 8;
  const shown = clients.filter((c) => c.id === value || !q || c.name.toLowerCase().includes(q) || c.email?.includes(q)).slice(0, many ? 12 : undefined);
  return (
    <View style={{ gap: Spacing.two }}>
      {many ? <Field label="Find a client" value={query} onChangeText={setQuery} placeholder="Name or email" /> : null}
      <Row>
        {shown.map((c) => (
          <Chip key={c.id} label={c.name} selected={c.id === value} onPress={() => onChange(c.id === value ? null : c)} />
        ))}
        {!adding ? <Chip label="+ New client" onPress={() => setAdding(true)} /> : null}
      </Row>
      {adding ? (
        <ClientForm
          compact
          onCancel={() => setAdding(false)}
          onSaved={(c) => {
            setClients([...clients, c]);
            setAdding(false);
            onChange(c);
          }}
        />
      ) : null}
      <ErrorText message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 3, alignSelf: 'flex-start' },
  pillSmall: { paddingHorizontal: Spacing.two, paddingVertical: 2 },
  formRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  formCell: { flex: 1, minWidth: 220 },
});
