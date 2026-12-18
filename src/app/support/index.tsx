import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ListRow } from '@/components/admin-ui';
import { HelpAnswers } from '@/components/help-answers';
import { StatusTag, TextArea, UnreadDot } from '@/components/support-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago } from '@/lib/admin';
import { LIMITS } from '@/lib/limits';
import { copyText, siteUrl } from '@/lib/share';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import { createTicket, myTickets, TOPICS, unreadForUser, type SupportTicket, type SupportTopic } from '@/lib/support';

/** Help & support: send a request (signed in or not) and, when signed in, see your earlier ones. */
export default function SupportScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const { error: listError } = useLoad(async () => (user ? setTickets(await myTickets(user.id)) : setTickets([])), `${user?.id ?? ''}-${reloadKey}`);

  const [topic, setTopic] = useState<SupportTopic>('question');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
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
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Help & support</ThemedText>
        <ThemedText themeColor="textSecondary">Find where things are below, or send us a note and a real person will get back to you.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Privacy, terms, refunds and community rules are on our{' '}
          <Link href="/legal" style={{ color: Accent }}>
            Legal and privacy
          </Link>{' '}
          pages.
        </ThemedText>
      </View>

      <HelpAnswers signedIn={!!user} />

      <ThemedText type="smallBold">Still stuck? Send us a note</ThemedText>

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
              <ErrorText message={listError} />
              {!tickets.length ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Nothing yet. Anything you send shows up here with our replies.
                </ThemedText>
              ) : (
                <View>
                  {tickets.map((t, i) => (
                    <Link key={t.id} href={`/support/${t.id}`} asChild>
                      <Pressable>
                        <ListRow last={i === tickets.length - 1}>
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={styles.titleRow}>
                              {unreadForUser(t) ? <UnreadDot /> : null}
                              <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                                {t.subject}
                              </ThemedText>
                            </View>
                            <ThemedText type="small" themeColor="textSecondary">
                              #{t.number} · {ago(t.last_message_at)}
                            </ThemedText>
                          </View>
                          <StatusTag status={t.status} />
                        </ListRow>
                      </Pressable>
                    </Link>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Already sent one?</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Open the private link from your confirmation to see our reply.{' '}
                <Link href="/sign-in?next=/support">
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  trap: { position: 'absolute', left: -10000, width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
