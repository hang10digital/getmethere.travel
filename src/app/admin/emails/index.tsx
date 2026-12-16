import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AdminNav, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { emailStatus, loadEmailStats, loadTemplateEdits, saveTemplate, type EmailStats, type EmailStatus, type TemplateEdit } from '@/lib/email-admin';
import { categoryLabel, EMAIL_GROUPS, EMAIL_TEMPLATES, type EmailTemplateDef } from '@/lib/email-templates';

/**
 * Admin → Emails: every email the app sends, grouped, with on/off switches and send counts. Tap one to edit its
 * words (src/app/admin/emails/[key].tsx). Defaults live in code; an edit is saved in email_templates.
 */
export default function AdminEmails() {
  const theme = useTheme();
  const [edits, setEdits] = useState<Map<string, TemplateEdit>>(new Map());
  const [stats, setStats] = useState<EmailStats | null>(null);
  const [status, setStatus] = useState<EmailStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTemplateEdits().then((rows) => setEdits(new Map(rows.map((r) => [r.key, r]))), (e: Error) => setError(e.message));
    loadEmailStats().then(setStats, () => undefined);
    emailStatus().then(setStatus, () => undefined);
  }, []);

  const toggle = async (def: EmailTemplateDef, on: boolean) => {
    const e = edits.get(def.key);
    const before = edits;
    setEdits(new Map(edits).set(def.key, { key: def.key, enabled: on, subject: e?.subject ?? null, body: e?.body ?? null, updated_at: new Date().toISOString() }));
    try {
      await saveTemplate(def.key, on, e?.subject ?? null, e?.body ?? null);
    } catch (err) {
      setEdits(before);
      setError((err as Error).message);
    }
  };

  const byKey = new Map((stats?.by_key ?? []).map((s) => [s.key, s]));
  const hookLive = !!stats?.last_auth_at;

  return (
    <Screen>
      <AdminNav title="Emails" intro="Every email the app sends. Change the words, switch one off, or send yourself a test. Edits go out from the next email." />
      <ErrorText message={error} />

      <StatGrid>
        <Stat label="Sent today" value={stats ? `${stats.today} / 100` : '…'} note="Resend free tier: 100 a day" />
        <Stat label="This month" value={stats ? `${stats.month.toLocaleString()} / 3,000` : '…'} note={`Alerts and trip emails stop at ${status?.cap ?? 90} a day`} />
        <Stat label="Failed, last 7 days" value={stats ? stats.failed_7d : '…'} />
      </StatGrid>

      <Card>
        <ThemedText type="smallBold">Setup</ThemedText>
        <Check ok={status?.resend} label="Sending (Resend)" off="RESEND_API_KEY isn’t set in Vercel, so no email can go out." />
        <Check
          ok={status ? status.hook && hookLive : undefined}
          label="Sign-up, password reset and sign-in emails"
          on={`Coming through these templates (last one ${stats?.last_auth_at ? new Date(stats.last_auth_at).toLocaleString() : ''}).`}
          off={
            status?.hook
              ? 'The secret is set. Waiting for the first one: switch the hook on in Supabase, then try Forgot password.'
              : `Still sent by Supabase with its own words. To use these: Supabase → Authentication → Hooks → Send Email → HTTPS, URL ${status?.hookUrl ?? 'https://<site>/api/email?op=auth'}, generate a secret, and add it to Vercel as SEND_EMAIL_HOOK_SECRET. Until then, each account email has “Copy for Supabase”.`
          }
        />
        <Check
          ok={status?.supportInbox}
          label="Support inbox"
          on="New support messages go to SUPPORT_INBOX."
          off="New support messages go to every admin’s email. Set SUPPORT_INBOX in Vercel to use one address."
          soft
        />
      </Card>

      <Pressable onPress={() => router.push('/admin/emails/layout')} style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected, opacity: pressed ? 0.8 : 1 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Shared layout and footer</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            The logo, colours and the footer line every email ends with (your address goes here).
          </ThemedText>
        </View>
        {edits.get('layout') ? <Tag label="Edited" tone="accent" /> : null}
        <ThemedText themeColor="textSecondary">›</ThemedText>
      </Pressable>

      {EMAIL_GROUPS.map((g) => (
        <View key={g.id} style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 20 }}>
            {g.label}
          </ThemedText>
          {EMAIL_TEMPLATES.filter((t) => t.group === g.id).map((t) => {
            const e = edits.get(t.key);
            const on = t.locked || e?.enabled !== false;
            const s = byKey.get(t.key);
            return (
              <Pressable
                key={t.key}
                onPress={() => router.push(`/admin/emails/${t.key}`)}
                style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected, opacity: pressed ? 0.8 : on ? 1 : 0.6 }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.titleRow}>
                    <ThemedText type="smallBold">{t.name}</ThemedText>
                    {e && (e.subject || e.body) ? <Tag label="Edited" tone="accent" /> : null}
                    {t.auth && !hookLive ? <Tag label="Needs Supabase hook" /> : null}
                    {t.locked ? <Tag label="Always on" /> : null}
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.when}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t.category ? `Follows “${categoryLabel(t.category)}” in people’s settings · has an unsubscribe link` : t.locked ? 'Account email · always sent' : 'Goes to everyone it applies to while switched on'}
                    {s ? ` · ${s.d30} sent in 30 days${s.failed ? ` · ${s.failed} failed` : ''}` : ''}
                  </ThemedText>
                </View>
                {t.locked ? null : (
                  <Switch
                    value={on}
                    onValueChange={(v) => toggle(t, v)}
                    trackColor={{ true: Accent, false: theme.backgroundSelected }}
                    accessibilityLabel={`${t.name} ${on ? 'on' : 'off'}`}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        No weekly digest yet: there’s nothing that would send one. People can already opt in to “News and tips” in their settings, ready for when there is.
      </ThemedText>
    </Screen>
  );
}

function Check({ ok, label, on, off, soft }: { ok: boolean | undefined; label: string; on?: string; off: string; soft?: boolean }) {
  const mark = ok === undefined ? '…' : ok ? '✓' : soft ? '•' : '!';
  const color = ok ? Accent : soft ? undefined : '#B45309';
  return (
    <View style={styles.check}>
      <ThemedText type="smallBold" style={[{ width: 18 }, color ? { color } : undefined]}>
        {mark}
      </ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold">{label}</ThemedText>
        {ok === undefined ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {ok ? (on ?? 'Ready.') : off}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  check: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
