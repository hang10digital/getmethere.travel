import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PlanLimitError, startFromTemplate, updateTrip } from '@/lib/api';
import { formatDay } from '@/lib/dates';
import { LIMITS } from '@/lib/limits';
import {
  type ClientFeedback,
  type ClientLink,
  clientPath,
  isPro,
  loadClientLinks,
  makeClientLink,
  markFeedbackSeen,
  setClientLinkOn,
  setFeedbackFeatured,
} from '@/lib/pro';
import { canNativeShare, copyText, nativeShare, siteUrl } from '@/lib/share';
import type { ItineraryItem, Trip, User } from '@/lib/types';

import { DateField } from './date-field';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText, Field, Row } from './ui';

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatDay(iso.slice(0, 10));
};

/**
 * The trip page's Clients tab, for the trip's owner. On the Planner plan: private client links (no account
 * needed), what clients said through them, and templates. On other plans: what the Planner plan adds.
 */
export function ClientPanel({ trip, items, user }: { trip: Trip; items: ItineraryItem[]; user: User }) {
  if (!isPro(user.plan)) return <ProUpsell />;
  return (
    <>
      <ClientLinks trip={trip} items={items} />
      <TemplateCard trip={trip} />
      <Card>
        <ThemedText type="smallBold">Your branding</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Your business name, logo and contact details show on client links and on the printed PDF.
        </ThemedText>
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label="Edit planner profile" variant="secondary" onPress={() => router.push('/pro')} />
        </View>
      </Card>
    </>
  );
}

export function ProUpsell() {
  return (
    <Card>
      <ThemedText type="smallBold">Plan trips for clients</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        With the Professional plan you can send clients a private link to their trip (no account needed), see their 👍, 👎 and comments, put your own
        logo on links and printouts, reuse trips as templates and be listed in Find a travel planner.
      </ThemedText>
      <Row>
        <Button label="See what's included" onPress={() => router.push('/pro')} />
        <Button label="Compare plans" variant="secondary" onPress={() => router.push('/pricing')} />
      </Row>
    </Card>
  );
}

function ClientLinks({ trip, items }: { trip: Trip; items: ItineraryItem[] }) {
  const theme = useTheme();
  const [links, setLinks] = useState<ClientLink[] | null>(null);
  const [feedback, setFeedback] = useState<ClientFeedback[]>([]);
  const [client, setClient] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // What was new when the tab opened stays marked "New" until you leave.
  const [fresh, setFresh] = useState<string[]>([]);

  const reload = () =>
    loadClientLinks(trip.id)
      .then((r) => {
        setLinks(r.links);
        setFeedback(r.feedback);
        return r;
      })
      .catch((e: Error) => {
        setLinks([]);
        setError(e.message);
        return null;
      });

  // Reloads whenever the trip page comes back into view (e.g. after previewing a client link).
  useFocusEffect(
    useCallback(() => {
      void reload().then((r) => {
        const unseen = r?.feedback.filter((f) => !f.seen).map((f) => f.id) ?? [];
        if (unseen.length) setFresh((had) => [...new Set([...had, ...unseen])]);
        void markFeedbackSeen(unseen).catch(() => undefined);
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [trip.id]),
  );

  const run = async (job: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await job();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (code: string) => {
    const ok = await copyText(siteUrl(clientPath(code)));
    setCopied(ok ? code : null);
    if (!ok) setError('Could not copy. Select the link and copy it yourself.');
    setTimeout(() => setCopied(null), 2000);
  };

  const titleOf = (itemId: string | null) => (itemId ? (items.find((i) => i.id === itemId)?.title ?? 'A plan that was removed') : 'The whole trip');
  const linkName = (code: string) => links?.find((l) => l.code === code)?.clientName || 'Client';

  return (
    <>
      <Card>
        <ThemedText type="smallBold">Share with clients</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Make a private link for each client. They see the itinerary with your branding, no account needed, and can 👍, 👎 and comment on each
          plan. Prices, files and the trip chat stay private.
        </ThemedText>
        <View style={styles.makeRow}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Field label="Client name" value={client} onChangeText={setClient} maxLength={80} placeholder="The Garcia family" />
          </View>
          <Button
            label={busy ? 'Making...' : 'Make client link'}
            disabled={busy}
            onPress={() =>
              void run(async () => {
                const code = await makeClientLink(trip.id, client);
                setClient('');
                await reload();
                void copy(code);
              })
            }
          />
        </View>
        {links?.map((l) => {
          const url = siteUrl(clientPath(l.code));
          return (
            <View key={l.code} style={[styles.link, { borderColor: theme.backgroundSelected, opacity: l.revoked ? 0.55 : 1 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' }}>
                <ThemedText type="smallBold">{l.clientName || 'Client link'}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {l.revoked ? 'Switched off' : l.opens ? `Opened ${l.opens} ${l.opens === 1 ? 'time' : 'times'}, last ${ago(l.openedAt!)}` : 'Not opened yet'}
                </ThemedText>
              </View>
              <ThemedText type="small" selectable numberOfLines={1} style={[styles.url, { backgroundColor: theme.background, color: theme.text }]}>
                {url}
              </ThemedText>
              <Row style={{ alignItems: 'center' }}>
                {!l.revoked ? (
                  <>
                    <Button label={copied === l.code ? 'Copied!' : 'Copy link'} onPress={() => void copy(l.code)} />
                    {canNativeShare() ? (
                      <Button label="Share..." variant="secondary" onPress={() => nativeShare(trip.title, `Here's your trip, "${trip.title}":`, url)} />
                    ) : null}
                    <TextAction label="Preview" onPress={() => router.push(clientPath(l.code) as never)} />
                  </>
                ) : null}
                <TextAction
                  label={l.revoked ? 'Switch back on' : 'Switch off'}
                  onPress={() =>
                    void run(async () => {
                      await setClientLinkOn(l.code, l.revoked);
                      await reload();
                    })
                  }
                />
              </Row>
            </View>
          );
        })}
        <ErrorText message={error} />
      </Card>

      <Card>
        <ThemedText type="smallBold">What clients said{feedback.length ? ` (${feedback.length})` : ''}</ThemedText>
        {!feedback.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Nothing yet. Their 👍, 👎 and comments show up here.
          </ThemedText>
        ) : (
          feedback.map((f) => (
            <View key={f.id} style={[styles.feedback, { borderColor: theme.backgroundSelected }]}>
              <ThemedText style={{ fontSize: 18 }}>{f.comment ? '💬' : f.vote === 1 ? '👍' : '👎'}</ThemedText>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="small">
                  <ThemedText type="smallBold">{f.authorName || linkName(f.code)}</ThemedText>
                  {f.comment ? ' on ' : f.vote === 1 ? ' likes ' : " isn't keen on "}
                  <ThemedText type="smallBold">{titleOf(f.itemId)}</ThemedText>
                </ThemedText>
                {f.comment ? <ThemedText type="small">{f.comment}</ThemedText> : null}
                {f.shareOk ? (
                  <View style={styles.featureRow}>
                    <Switch
                      value={!!f.featured}
                      onValueChange={(v) =>
                        void run(async () => {
                          await setFeedbackFeatured(f.id, v);
                          setFeedback((list) => list.map((x) => (x.id === f.id ? { ...x, featured: v } : x)));
                        })
                      }
                      trackColor={{ true: Accent }}
                      accessibilityLabel="Show on my planner profile"
                    />
                    <ThemedText type="small" themeColor="textSecondary">
                      {f.featured ? 'Shown on your planner profile' : 'They said you can quote this. Show on your profile?'}
                    </ThemedText>
                  </View>
                ) : null}
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {ago(f.createdAt)}
                  {f.authorName && links && links.length > 1 ? ` · ${linkName(f.code)} link` : ''}
                </ThemedText>
              </View>
              {fresh.includes(f.id) ? (
                <View style={[styles.newPill, { backgroundColor: AccentTint }]}>
                  <ThemedText type="small" style={{ color: '#0B5D52', fontWeight: '700', fontSize: 11 }}>
                    New
                  </ThemedText>
                </View>
              ) : null}
            </View>
          ))
        )}
      </Card>
    </>
  );
}

/** Mark a trip as a template, and start a new client trip from it with new dates. */
function TemplateCard({ trip }: { trip: Trip }) {
  const [starting, setStarting] = useState(false);
  const [title, setTitle] = useState(trip.title);
  const [start, setStart] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const on = !!trip.isTemplate;

  const toggle = async (value: boolean) => {
    setError(null);
    try {
      await updateTrip(trip.id, { isTemplate: value });
    } catch (e) {
      setError(/is_template|schema cache/.test((e as Error).message) ? 'Templates need a database update first: run pro-planners.sql.' : (e as Error).message);
    }
  };

  const go = async () => {
    setError(null);
    setBusy(true);
    try {
      const id = await startFromTemplate(trip.id, title, start || null);
      router.push(`/trips/${id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={styles.switchRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Use as a template</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Reuse this trip for new clients: every plan is copied and moved to the new dates. Booking codes aren&apos;t copied. Public templates
            show as sample trips on your planner profile.
          </ThemedText>
        </View>
        <Switch value={on} onValueChange={(v) => void toggle(v)} trackColor={{ true: Accent }} accessibilityLabel="Use as a template" />
      </View>
      {on ? (
        starting ? (
          <View style={{ gap: Spacing.two }}>
            <Field label="New trip name" value={title} onChangeText={setTitle} maxLength={LIMITS.tripTitle} />
            <Row>
              <DateField label={trip.startDate ? `Starts on (was ${formatDay(trip.startDate)})` : 'Starts on'} value={start} onChange={setStart} />
            </Row>
            <Row>
              <Button label={busy ? 'Making...' : 'Make the new trip'} disabled={busy || !title.trim()} onPress={() => void go()} />
              <Button label="Cancel" variant="secondary" onPress={() => setStarting(false)} />
            </Row>
          </View>
        ) : (
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="Start a new trip from this template" variant="secondary" onPress={() => setStarting(true)} />
          </View>
        )
      ) : null}
      <ErrorText message={error} />
    </Card>
  );
}

function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  makeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, flexWrap: 'wrap' },
  link: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  url: { borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one + 2 },
  feedback: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', borderTopWidth: 1, paddingTop: Spacing.two },
  newPill: { borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
});
