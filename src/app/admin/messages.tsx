import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Action, AdminNav, ListRow, Tag } from '@/components/admin-ui';
import { Pill } from '@/components/explore-ui';
import { BannerLine } from '@/components/site-banner';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { ago } from '@/lib/admin';
import { loadBroadcasts, sendBroadcast, type Broadcast } from '@/lib/admin-tools';
import { setSiteSetting, useSiteSetting, type SiteBanner } from '@/lib/site-settings';

function useInput(multiline = false) {
  const theme = useTheme();
  return {
    style: {
      borderWidth: 1,
      borderRadius: 8,
      borderColor: theme.backgroundSelected,
      backgroundColor: theme.background,
      color: theme.text,
      paddingHorizontal: Spacing.two,
      paddingVertical: 8,
      fontSize: 15,
      ...(multiline ? { minHeight: 90, textAlignVertical: 'top' as const } : {}),
    },
    placeholderTextColor: theme.textSecondary,
  };
}

const LINK = /^(\/[^/].*|https:\/\/.+)$/;

/** Admin → Messages: the site banner, and a message to everyone (🔔 + email to those who opted in). */
export default function AdminMessages() {
  return (
    <Screen>
      <AdminNav
        title="Messages"
        intro="Tell everyone something: a banner across the top of every page, or a message in everyone's 🔔 (and an email to people who opted in to News and tips)."
      />
      <BannerEditor />
      <MessageEveryone />
    </Screen>
  );
}

function BannerEditor() {
  const current = useSiteSetting('banner');
  const input = useInput();
  const [text, setText] = useState(current?.text ?? '');
  const [href, setHref] = useState(current?.href ?? '');
  const [linkLabel, setLinkLabel] = useState(current?.linkLabel ?? '');
  const [tone, setTone] = useState<SiteBanner['tone']>(current?.tone ?? 'info');
  const [until, setUntil] = useState(current?.until ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const draft: SiteBanner = { text: text.trim(), href: href.trim() || undefined, linkLabel: linkLabel.trim() || undefined, tone, until: until.trim() || undefined };

  const save = async () => {
    setError(null);
    setSaved(null);
    if (!draft.text) return setError('Write the banner first.');
    if (draft.href && !LINK.test(draft.href)) return setError('Links start with / (a page here) or https://');
    if (draft.until && !/^\d{4}-\d{2}-\d{2}$/.test(draft.until)) return setError('Write the last day as YYYY-MM-DD, or leave it empty.');
    try {
      await setSiteSetting('banner', draft);
      setSaved('Live. Everyone sees it on their next page load.');
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async () => {
    setError(null);
    try {
      await setSiteSetting('banner', null);
      setText('');
      setHref('');
      setLinkLabel('');
      setUntil('');
      setSaved('Banner taken down.');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
        <ThemedText type="smallBold">Site banner</ThemedText>
        {current?.text ? <Tag label="Live" tone="accent" /> : <Tag label="Off" />}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        One line under the header on every page, e.g. planned downtime or a new feature. People can close it; a new banner shows again.
      </ThemedText>
      <TextInput value={text} onChangeText={setText} placeholder="We're down for maintenance Sunday 2 to 3 AM PT" maxLength={160} accessibilityLabel="Banner text" {...input} />
      <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
        <TextInput value={href} onChangeText={setHref} placeholder="Link (optional): /pricing or https://…" autoCapitalize="none" maxLength={300} accessibilityLabel="Banner link" {...input} style={[input.style, { flex: 2, minWidth: 220 }]} />
        <TextInput value={linkLabel} onChangeText={setLinkLabel} placeholder="Link words (Learn more)" maxLength={30} accessibilityLabel="Link words" {...input} style={[input.style, { flex: 1, minWidth: 160 }]} />
        <TextInput value={until} onChangeText={setUntil} placeholder="Last day (YYYY-MM-DD)" maxLength={10} accessibilityLabel="Last day" {...input} style={[input.style, { flex: 1, minWidth: 160 }]} />
      </View>
      <Row>
        <Pill label="Info (green)" selected={tone !== 'warning'} onPress={() => setTone('info')} />
        <Pill label="Warning (yellow)" selected={tone === 'warning'} onPress={() => setTone('warning')} />
      </Row>
      {draft.text ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            Preview
          </ThemedText>
          <View style={{ borderRadius: 8, overflow: 'hidden' }}>
            <BannerLine banner={draft} onClose={() => undefined} />
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label={current?.text ? 'Update banner' : 'Put it up'} onPress={save} />
        {current?.text ? <Action label="Take it down" tone="danger" confirm="Tap again to take it down" onPress={remove} /> : null}
        {saved ? (
          <ThemedText type="small" themeColor="textSecondary">
            {saved}
          </ThemedText>
        ) : null}
      </View>
      <ErrorText message={error} />
    </Card>
  );
}

function MessageEveryone() {
  const input = useInput();
  const area = useInput(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [href, setHref] = useState('');
  const [bell, setBell] = useState(true);
  const [email, setEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [past, setPast] = useState<Broadcast[]>([]);
  const { error: loadError } = useLoad(() => loadBroadcasts().then(setPast), `broadcasts:${version}`);

  const send = async (test: boolean) => {
    setError(null);
    setResult(null);
    if (!title.trim()) return setError('Write a title first.');
    if (!bell && !email) return setError('Pick the bell, email or both.');
    if (href.trim() && !LINK.test(href.trim())) return setError('Links start with / (a page here) or https://');
    try {
      const n = await sendBroadcast({ title: title.trim(), body: body.trim(), href: href.trim(), bell, email, test });
      setResult(
        test
          ? `Sent to you only. Check your 🔔${email ? ' and your inbox (within 10 minutes)' : ''}.`
          : `Sent to ${n.toLocaleString('en-US')} ${n === 1 ? 'account' : 'accounts'}.${email ? ' Emails go out over the next runs, to people who opted in, within the daily email limit.' : ''}`,
      );
      if (!test) {
        setTitle('');
        setBody('');
        setHref('');
      }
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Message everyone</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Goes into every account&apos;s 🔔 (unless they turned News and tips off). Email only reaches people who opted in to News and tips by email; the
        words are the &quot;Message to everyone&quot; template in Admin → Emails. Send a test to yourself first.
      </ThemedText>
      <TextInput value={title} onChangeText={setTitle} placeholder="Title: Trip drafts are now twice as fast" maxLength={120} accessibilityLabel="Title" {...input} />
      <TextInput value={body} onChangeText={setBody} placeholder="The message (optional, up to 600 characters)" maxLength={600} multiline accessibilityLabel="Message" {...area} />
      <TextInput value={href} onChangeText={setHref} placeholder="Where a tap goes (optional): /trips/ai or https://…" autoCapitalize="none" maxLength={300} accessibilityLabel="Link" {...input} />
      <Row>
        <Pill label="🔔 Bell" selected={bell} onPress={() => setBell(!bell)} />
        <Pill label="✉️ Email (opted-in)" selected={email} onPress={() => setEmail(!email)} />
      </Row>
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label="Send a test to me" variant="secondary" onPress={() => void send(true)} />
        <Action label="Send to everyone" tone="accent" confirm="Tap again: sends to every account" onPress={() => send(false)} />
      </View>
      {result ? (
        <ThemedText type="small" themeColor="textSecondary">
          {result}
        </ThemedText>
      ) : null}
      <ErrorText message={error ?? loadError} />

      {past.length ? (
        <View style={{ marginTop: Spacing.two }}>
          <ThemedText type="smallBold">Sent before</ThemedText>
          {past.map((b, i) => (
            <ListRow key={b.id} last={i === past.length - 1}>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
                  <ThemedText type="smallBold">{b.title}</ThemedText>
                  {b.test ? <Tag label="Test" /> : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {ago(b.created_at)}
                  {b.created_by_name ? ` by ${b.created_by_name}` : ''} · {b.people.toLocaleString('en-US')} {b.to_bell ? 'in the bell' : 'people'}
                  {b.to_email ? ` · ${b.emailed.toLocaleString('en-US')} emailed${b.waiting ? `, ${b.waiting.toLocaleString('en-US')} waiting` : ''}` : ''}
                </ThemedText>
              </View>
            </ListRow>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
