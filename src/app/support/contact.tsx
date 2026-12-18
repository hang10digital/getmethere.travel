import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { YourRequests } from '@/components/help-centre';
import { BackLink } from '@/components/hero-top';
import { TextArea } from '@/components/support-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { LIMITS } from '@/lib/limits';
import { copyText, siteUrl } from '@/lib/share';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import { usePageMeta } from '@/lib/page-meta';
import { createTicket, TOPICS, type SupportTopic } from '@/lib/support';

/**
 * Contact support: send a request (signed in or not) and, when signed in, see your earlier ones. Help articles live
 * on the Help centre (/support). `?about=` (an article or a search with no answer) starts the subject; `?from=`
 * says where they came from.
 */
export default function ContactSupportScreen() {
  usePageMeta({ title: 'Contact support', description: 'Send getmethere a question, a problem or an idea and a real person will get back to you.' });
  const { from, about } = useLocalSearchParams<{ from?: string; about?: string }>();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [reloadKey, setReloadKey] = useState(0);

  const [topic, setTopic] = useState<SupportTopic>('question');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(() => (about ? `About ${about}`.slice(0, LIMITS.supportSubject) : ''));
  const [body, setBody] = useState('');
  const [website, setWebsite] = useState(''); // hidden; only bots fill it in
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ id: string | null; number: number; access_key: string | null; email: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!authReady) return null;

  const send = async () => {
    setError(null);
    if (!user && !name.trim()) return setError('Please add your name.');
    if (!user && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError('Please check your email address.');
    if (!subject.trim()) return setError('Please add a subject.');
    if (!body.trim()) return setError('Please write a message.');
    setBusy(true);
    try {
      const r = await createTicket({ name: user?.name ?? name, email: user?.email ?? email, topic, subject, body, page: from, website });
      setSent({ ...r, email: user?.email ?? email.trim() });
      setSubject('');
      setBody('');
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const privateLink = sent?.id && sent.access_key ? `/support/${sent.id}?key=${sent.access_key}` : null;

  return (
    <Screen>
      <BackLink parent={{ label: 'Help & support', href: '/support' }} title="Contact support" />
      <View style={{ gap: Spacing.one }}>
        <ThemedText {...heading(1)} type="subtitle">Contact support</ThemedText>
        <ThemedText themeColor="textSecondary">
          Send us a question, a problem or an idea and a real person will get back to you. Looking for how something works?{' '}
          <Link href="/support">
            <ThemedText style={{ color: Accent }}>Browse help articles</ThemedText>
          </Link>
        </ThemedText>
      </View>

      <View style={styles.columns}>
        <View style={styles.main}>
          {sent ? (
            <Card>
              <ThemedText type="smallBold">Thanks, we’ve got it{sent.number ? ` (request #${sent.number})` : ''}.</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {user
                  ? 'We’ll reply here. You’ll find it under Your requests.'
                  : `We’ll get back to you at ${sent.email}. You can also follow your request at its private link, so keep it somewhere safe.`}
              </ThemedText>
              <Row style={{ alignItems: 'center', gap: Spacing.three }}>
                {sent.id ? (
                  <Link href={(privateLink ?? `/support/${sent.id}`) as Href} asChild>
                    <Pressable hitSlop={8}>
                      <ThemedText type="smallBold" style={{ color: Accent }}>
                        View request
                      </ThemedText>
                    </Pressable>
                  </Link>
                ) : null}
                {privateLink ? (
                  <Pressable hitSlop={8} onPress={async () => setCopied(await copyText(siteUrl(privateLink)))}>
                    <ThemedText type="smallBold" themeColor="textSecondary">
                      {copied ? 'Link copied' : 'Copy link'}
                    </ThemedText>
                  </Pressable>
                ) : null}
                <Pressable hitSlop={8} onPress={() => setSent(null)}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    Send another
                  </ThemedText>
                </Pressable>
              </Row>
            </Card>
          ) : (
            <View style={{ gap: Spacing.three }}>
              <View style={{ gap: Spacing.two }}>
                <ThemedText type="smallBold">What’s it about?</ThemedText>
                <View style={styles.chips}>
                  {TOPICS.map((t) => (
                    <Chip key={t.value} label={t.label} selected={topic === t.value} onPress={() => setTopic(t.value)} />
                  ))}
                </View>
              </View>
              {user ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Sending as {user.name} ({user.email})
                </ThemedText>
              ) : (
                <Row>
                  <Field label="Your name" value={name} onChangeText={setName} maxLength={LIMITS.name} autoComplete="name" />
                  <Field
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </Row>
              )}
              <Field label="Subject" value={subject} onChangeText={setSubject} maxLength={LIMITS.supportSubject} placeholder="A few words" />
              <TextArea
                label="Message"
                value={body}
                onChangeText={setBody}
                maxLength={LIMITS.supportMessage}
                placeholder={topic === 'problem' ? 'What happened, and what did you expect? Which page were you on?' : 'How can we help?'}
              />
              {/* Honeypot: hidden from people and screen readers, so only bots fill it in. */}
              <View style={styles.trap} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <TextInput value={website} onChangeText={setWebsite} tabIndex={-1} autoComplete="off" placeholder="Website" />
              </View>
              <ErrorText message={error} />
              <Button label={busy ? 'Sending…' : 'Send'} onPress={send} disabled={busy} />
            </View>
          )}
        </View>

        <View style={styles.side}>
          {user ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Your requests</ThemedText>
              <YourRequests userId={user.id} reloadKey={reloadKey} />
            </View>
          ) : (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Already sent one?</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Open the private link from your confirmation to see our reply.{' '}
                <Link href="/sign-in?next=/support/contact">
                  <ThemedText type="small" style={{ color: Accent }}>
                    Sign in
                  </ThemedText>
                </Link>{' '}
                to keep all your requests in one place.
              </ThemedText>
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.five, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexShrink: 1, flexBasis: 420, gap: Spacing.three },
  side: { flexGrow: 2, flexBasis: 280 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  trap: { position: 'absolute', left: -10000, width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
