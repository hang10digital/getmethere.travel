import { useLocalSearchParams } from 'expo-router';
import { createElement, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Switch, TextInput, useWindowDimensions, View } from 'react-native';

import { Action, AdminNav, Tag } from '@/components/admin-ui';
import { BackLink } from '@/components/hero-top';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadTemplateEdits, resetTemplate, saveTemplate, sendTestEmail, type TemplateEdit } from '@/lib/email-admin';
import {
  categoryLabel,
  DEFAULT_FOOTER,
  renderEmail,
  sampleVars,
  templateDef,
  unknownVars,
  type EmailTemplateDef,
  type EmailVars,
} from '@/lib/email-templates';

/** Supabase's own template variables, for "Copy for Supabase" when the Send Email Hook isn't switched on. */
const SUPABASE_VARS: EmailVars = { confirm_url: '{{ .ConfirmationURL }}', code: '{{ .Token }}', email: '{{ .Email }}', new_email: '{{ .NewEmail }}', first_name: 'there' };

/** Edit one email: subject, body with {{variables}}, on/off, live preview with sample data, send a test to yourself. */
export default function EditEmail() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const isLayout = key === 'layout';
  const def = isLayout ? null : templateDef(String(key));
  const theme = useTheme();
  const wide = useWindowDimensions().width >= 1000;

  const [loaded, setLoaded] = useState(false);
  const [edit, setEdit] = useState<TemplateEdit | null>(null);
  const [footerEdit, setFooterEdit] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [view, setView] = useState<'html' | 'text'>('html');
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadTemplateEdits().then(
      (rows) => {
        const mine = rows.find((r) => r.key === key) ?? null;
        const layout = rows.find((r) => r.key === 'layout');
        setEdit(mine);
        setFooterEdit(layout?.body ?? null);
        setSubject(mine?.subject ?? def?.subject ?? '');
        setBody(isLayout ? (mine?.body ?? DEFAULT_FOOTER) : (mine?.body ?? def?.body ?? ''));
        setEnabled(mine?.enabled ?? true);
        setLoaded(true);
      },
      (e: Error) => {
        setError(e.message);
        setSubject(def?.subject ?? '');
        setBody(isLayout ? DEFAULT_FOOTER : (def?.body ?? ''));
        setLoaded(true);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const footer = isLayout ? body : footerEdit?.trim() || DEFAULT_FOOTER;
  const preview = useMemo(() => {
    const sample = def ?? LAYOUT_SAMPLE;
    return renderEmail({ subject: isLayout ? sample.subject : subject, body: isLayout ? sample.body : body }, sampleVars(sample), {
      footer,
      reason: sample.category ? `You’re getting this because ${categoryLabel(sample.category).toLowerCase()} emails are on for your account.` : undefined,
      unsubscribeUrl: sample.category ? 'https://getmethere.travel/api/email?op=unsubscribe' : undefined,
      categoryLabel: sample.category ? categoryLabel(sample.category).toLowerCase() : undefined,
      settingsUrl: sample.category ? 'https://getmethere.travel/settings/notifications' : undefined,
    });
  }, [def, isLayout, subject, body, footer]);

  if (!def && !isLayout) {
    return (
      <Screen>
        <BackLink parent={{ label: 'Emails', href: '/admin/emails' }} />
        <ThemedText>No email called “{key}”.</ThemedText>
      </Screen>
    );
  }

  const name = def?.name ?? 'Shared layout and footer';
  const original = isLayout ? DEFAULT_FOOTER : def!.body;
  const changed = isLayout ? body.trim() !== (edit?.body ?? DEFAULT_FOOTER) : subject !== (edit?.subject ?? def!.subject) || body !== (edit?.body ?? def!.body) || enabled !== (edit?.enabled ?? true);
  const typos = def ? unknownVars(`${subject}\n${body}`, def) : [];

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const msg = await fn();
      if (msg) setNote(msg);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      if (!isLayout && !subject.trim()) throw new Error('The subject can’t be empty.');
      // Saved as "no change" (null) when it matches the default, so later default improvements still reach it.
      const s = isLayout || subject === def!.subject ? null : subject;
      const b = body === original ? null : body;
      const saved = await saveTemplate(String(key), enabled, s, b);
      setEdit(saved);
      return 'Saved. The next email uses it.';
    });

  const reset = () =>
    run(async () => {
      await resetTemplate(String(key));
      setEdit(null);
      setSubject(def?.subject ?? '');
      setBody(original);
      setEnabled(true);
      return 'Back to the default words.';
    });

  const test = () =>
    run(async () => {
      const r = await sendTestEmail(def?.key ?? 'welcome', isLayout ? undefined : { subject, body });
      return `Test sent to ${r.to}${changed ? ' (with your unsaved changes)' : ''}.`;
    });

  const copyForSupabase = () =>
    run(async () => {
      const r = renderEmail({ subject, body }, SUPABASE_VARS, { footer });
      if (Platform.OS !== 'web' || !navigator.clipboard) throw new Error('Copying works in a browser.');
      await navigator.clipboard.writeText(r.html);
      return 'HTML copied. Paste it into Supabase → Authentication → Emails → this template’s Message body.';
    });

  const editor = (
    <View style={{ gap: Spacing.three, flex: 1, minWidth: 0 }}>
      {def ? (
        <Card>
          <View style={styles.titleRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">{def.locked ? 'Always on' : enabled ? 'On' : 'Off: this email isn’t sent'}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {def.when}
              </ThemedText>
            </View>
            {def.locked ? <Tag label="Account email" /> : <Switch value={enabled} onValueChange={setEnabled} trackColor={{ true: Accent, false: theme.backgroundSelected }} accessibilityLabel="Send this email" />}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {def.category
              ? `Only goes to people with “${categoryLabel(def.category)}” emails on in Settings → Notifications, and ends with an unsubscribe link for it.`
              : 'An account email: it goes whatever someone’s notification settings say, with no unsubscribe link.'}
            {def.auth ? ' Sent through Supabase’s Send Email Hook.' : ''}
          </ThemedText>
        </Card>
      ) : null}

      {isLayout ? (
        <Field label="Footer line (every email)" value={body} onChangeText={setBody} placeholder={DEFAULT_FOOTER} maxLength={200} />
      ) : (
        <>
          <Field label="Subject" value={subject} onChangeText={setSubject} maxLength={200} />
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Body</ThemedText>
            <TextInput
              value={body}
              onChangeText={setBody}
              multiline
              maxLength={6000}
              style={[styles.body, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
              accessibilityLabel="Email body"
            />
            <ThemedText type="small" themeColor="textSecondary">
              # Title · blank line = new paragraph · [Button](link) on its own line · - bullet · **bold**
            </ThemedText>
          </View>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Variables (tap to add)</ThemedText>
            <Row>
              {def!.vars.map((v) => (
                <Chip key={v.name} label={`{{${v.name}}}`} selected={false} onPress={() => setBody(`${body.replace(/\s+$/, '')}${v.block ? '\n\n' : ' '}{{${v.name}}}`)} />
              ))}
            </Row>
            {def!.vars.map((v) => (
              <ThemedText key={v.name} type="small" themeColor="textSecondary">
                {`{{${v.name}}}`} {v.about}
              </ThemedText>
            ))}
          </View>
          {typos.length ? (
            <ThemedText type="small" style={{ color: '#B45309' }}>
              Not a variable for this email, so it’ll show blank: {typos.map((t) => `{{${t}}}`).join(', ')}
            </ThemedText>
          ) : null}
        </>
      )}

      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy || !loaded || !changed} />
        <Button label="Send a test to me" variant="secondary" onPress={test} disabled={busy} />
        {def?.auth ? <Button label="Copy for Supabase" variant="tertiary" onPress={copyForSupabase} disabled={busy} /> : null}
        {edit ? <Action label="Back to default" confirm="Tap again to reset" onPress={reset} /> : null}
      </Row>
      {note ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {note}
        </ThemedText>
      ) : null}
      <ErrorText message={error} />
    </View>
  );

  const previewPane = (
    <View style={{ gap: Spacing.two, flex: 1, minWidth: 0 }}>
      <View style={styles.titleRow}>
        <ThemedText type="smallBold" style={{ flex: 1 }}>
          Preview with sample data
        </ThemedText>
        <Segmented options={[{ value: 'html', label: 'Email' }, { value: 'text', label: 'Plain text' }]} value={view} onChange={setView} small />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Subject: <ThemedText type="smallBold">{preview.subject}</ThemedText>
      </ThemedText>
      {view === 'html' && Platform.OS === 'web' ? (
        createElement('iframe', {
          title: 'Email preview',
          srcDoc: preview.html,
          sandbox: '',
          style: { width: '100%', height: 640, border: `1px solid ${theme.backgroundSelected}`, borderRadius: 12, background: '#F4F5F4' },
        })
      ) : (
        <View style={[styles.textPreview, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="small" style={{ fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) }}>
            {preview.text}
          </ThemedText>
        </View>
      )}
    </View>
  );

  return (
    <Screen>
      <BackLink parent={{ label: 'Emails', href: '/admin/emails' }} />
      <AdminNav title={name} />
      <View style={[styles.split, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        {editor}
        {previewPane}
      </View>
    </Screen>
  );
}

/** What the layout page previews: a short sample email. */
const LAYOUT_SAMPLE: EmailTemplateDef = {
  key: 'trip_invite',
  group: 'trips',
  name: 'Sample',
  when: '',
  category: 'trips',
  from: 'hello',
  subject: 'Sam K. invited you to Lisbon in May',
  body: '# Sam K. invited you to Lisbon in May\n\nSay if you’re going, maybe or can’t make it.\n\n[See the trip]({{link}})',
  vars: [{ name: 'link', sample: 'https://getmethere.travel/trips/abc', about: '' }],
};

const styles = StyleSheet.create({
  split: { gap: Spacing.four },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  body: { minHeight: 280, borderWidth: 1, borderRadius: 12, padding: Spacing.three, fontSize: 14, lineHeight: 20, textAlignVertical: 'top' },
  textPreview: { borderWidth: 1, borderRadius: 12, padding: Spacing.three },
});
