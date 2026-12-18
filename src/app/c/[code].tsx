import { onPhotoText } from '@/components/photo-scrim';
import { Image } from '@/components/image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ClientToday } from '@/components/client-today';
import { ItemRow } from '@/components/item-row';
import { OptionsBox } from '@/components/option-ui';
import { localToday } from '@/lib/local-today';
import { DayHeader } from '@/components/itinerary-views';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { TravelLoading } from '@/components/travel-loading';
import { Button, Card, ErrorText, Screen, Segmented } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { daysBetween, formatRange } from '@/lib/dates';
import { itemTime, tripPlaces } from '@/lib/item-types';
import { usePageTitle } from '@/lib/nav-trail';
import { dayUnits, optionSets, settled } from '@/lib/options';
import {
  addClientFeedback,
  approveClientTrip,
  type ClientFeedback,
  type ClientTrip,
  loadClientTrip,
  pickClientOption,
  websiteHref,
  websiteLabel,
} from '@/lib/pro';
import { formatPhone, phoneHref } from '@/lib/phone';
import type { ItineraryItem } from '@/lib/types';

/**
 * /c/<code>: a trip a pro planner shared with a client who has no account. Read-only, branded with the
 * planner's business, and the client can 👍 / 👎 and comment on each plan or leave a note on the whole trip.
 * Prices, files and the trip chat are never shown here.
 */
export default function ClientTripScreen() {
  // ?view=today opens the on-the-trip view (the planner's "Preview on the trip").
  const { code, view } = useLocalSearchParams<{ code: string; view?: string }>();
  const [data, setData] = useState<ClientTrip | null>(null);
  const { loading, error } = useLoad(() => loadClientTrip(code ?? '').then(setData), code ?? '');
  usePageTitle(data?.trip.title);

  if (loading) return <TravelLoading />;
  if (!data)
    return (
      <Screen>
        <Card>
          <ThemedText type="subtitle" style={{ fontSize: 24 }}>
            This link isn&apos;t working
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            {error ?? 'It may have been switched off. Ask your travel planner for a new one.'}
          </ThemedText>
        </Card>
      </Screen>
    );
  return <ClientTripView data={data} onChange={setData} startOnToday={view === 'today'} reload={() => loadClientTrip(code ?? '').then((d) => d && setData(d))} />;
}

function ClientTripView({
  data,
  onChange,
  startOnToday,
  reload,
}: {
  data: ClientTrip;
  onChange: (d: ClientTrip) => void;
  startOnToday: boolean;
  reload: () => Promise<unknown>;
}) {
  const onFeedback = (feedback: ClientFeedback[]) => onChange({ ...data, feedback });
  const theme = useTheme();
  const { trip, items, planner } = data;
  const brand = planner.businessName || planner.name;
  const firstName = planner.name.split(' ')[0];
  const [author, setAuthor] = useState(data.clientName);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  // The client lets the planner quote their note as a review (pro planners only).
  const [share, setShare] = useState(true);
  // During the trip the link opens on today's plans; "Whole trip" shows everything.
  const today = localToday();
  const ongoing = !!trip.startDate && !!trip.endDate && trip.startDate <= today && today <= trip.endDate;
  const [mode, setMode] = useState<'today' | 'trip'>(ongoing || startOnToday ? 'today' : 'trip');
  // Sets of options whose pick the client reopened to look again.
  const [reopened, setReopened] = useState<string[]>([]);
  const sets = optionSets(items);
  const undecided = [...sets.values()].filter((set) => !set.some((i) => i.details.picked) && set[0].day).length;
  const contact = [
    planner.phone ? { label: `Call ${formatPhone(planner.phone) ?? planner.phone}`, href: phoneHref(planner.phone) ?? `tel:${planner.phone}` } : null,
    planner.contactEmail ? { label: 'Email', href: `mailto:${planner.contactEmail}?subject=${encodeURIComponent(trip.title)}` } : null,
  ].filter((c): c is { label: string; href: string } => !!c);

  const pick = async (itemId: string, on: boolean) => {
    const item = items.find((i) => i.id === itemId);
    const set = item?.details.choice ? sets.get(item.details.choice) : undefined;
    if (!item || !set) return;
    setError(null);
    try {
      await pickClientOption(data.code, item, set, author, on);
      setReopened((r) => r.filter((g) => g !== item.details.choice));
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const approve = async (on: boolean) => {
    setError(null);
    try {
      await approveClientTrip(data.code, author, on);
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const dated = items.filter((i) => i.day);
  const options = items.filter((i) => !i.day);
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [...new Set(dated.map((i) => i.day!))].sort();
  const byDay = new Map<string, ItineraryItem[]>();
  for (const i of dated) (byDay.get(i.day!) ?? byDay.set(i.day!, []).get(i.day!)!).push(i);
  for (const list of byDay.values()) list.sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
  const tripNotes = data.feedback.filter((f) => !f.itemId && f.comment && !f.kind);

  const send = async (itemId: string | null, input: { vote?: 1 | -1 | 0; comment?: string; share?: boolean }) => {
    setError(null);
    try {
      await addClientFeedback(data.code, { itemId, ...input, authorName: author });
      const now = new Date().toISOString();
      const kept = input.comment ? data.feedback : data.feedback.filter((f) => !(f.itemId === itemId && !f.comment));
      const added: ClientFeedback[] =
        input.comment || input.vote
          ? [{ id: `new-${now}`, code: data.code, itemId, vote: input.comment ? null : (input.vote as 1 | -1), comment: input.comment ?? null, authorName: author || null, createdAt: now }]
          : [];
      onFeedback([...kept, ...added]);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const feedbackFor = (item: ItineraryItem) => (
    <PlanFeedback
      feedback={data.feedback.filter((f) => f.itemId === item.id)}
      onVote={(v) => void send(item.id, { vote: v })}
      onComment={(c) => send(item.id, { comment: c })}
    />
  );

  return (
    <Screen>
      <View style={[styles.brandBar, { borderColor: theme.backgroundSelected }]}>
        <View style={styles.brandLeft}>
          {planner.logoUrl ? (
            <Image source={{ uri: planner.logoUrl }} style={styles.logo} contentFit="contain" accessibilityLabel={`${brand} logo`} />
          ) : planner.avatarUrl ? (
            <Image source={{ uri: planner.avatarUrl }} style={[styles.logo, { borderRadius: 22 }]} contentFit="cover" />
          ) : null}
          <View style={{ flexShrink: 1 }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              {brand}
            </ThemedText>
            {planner.businessName ? (
              <ThemedText type="small" themeColor="textSecondary">
                Planned by {planner.name}
              </ThemedText>
            ) : null}
          </View>
        </View>
        {data.clientName ? (
          <ThemedText type="small" themeColor="textSecondary">
            Prepared for <ThemedText type="smallBold">{data.clientName}</ThemedText>
          </ThemedText>
        ) : null}
      </View>

      <TripCover hero trip={trip} height={mode === 'today' ? 200 : 280}>
        <View style={styles.heroBottom}>
          {trip.startDate && trip.endDate ? <ThemedText style={styles.heroDates}>{formatRange(trip.startDate, trip.endDate)}</ThemedText> : null}
          <ThemedText {...heading(1)} style={styles.heroTitle}>{trip.title}</ThemedText>
          {mode === 'trip' && tripPlaces(settled(items)).length ? <ThemedText style={styles.heroDates}>{tripPlaces(settled(items)).slice(0, 5).join(' · ')}</ThemedText> : null}
        </View>
      </TripCover>

      {mode === 'trip' ? (
      <View style={[styles.intro, { backgroundColor: AccentTint }]}>
        <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
          {firstName} put this trip together for you.
        </ThemedText>
        <ThemedText type="small" style={{ color: '#2d5a54' }}>
          Tap 👍 or 👎 on any plan and add a comment if you&apos;d like something changed
          {sets.size ? ', pick between the options, and approve the plan when you’re happy' : ', and approve the plan when you’re happy'}. {firstName} sees it
          straight away. You don&apos;t need an account.
        </ThemedText>
        <View style={styles.nameRow}>
          <ThemedText type="small" style={{ color: '#2d5a54' }}>
            Your name
          </ThemedText>
          <TextInput
            value={author}
            onChangeText={setAuthor}
            maxLength={60}
            placeholder="So they know who said what"
            placeholderTextColor="#6b8f8a"
            style={[styles.nameInput, { color: '#0b3d36' }]}
          />
        </View>
      </View>
      ) : null}

      <ErrorText message={error} />

      {trip.startDate ? (
        <Segmented
          options={[
            { value: 'today', label: ongoing ? 'Today' : 'On the trip' },
            { value: 'trip', label: 'Whole trip' },
          ]}
          value={mode}
          onChange={setMode}
          accessibilityLabel="What to show"
        />
      ) : null}

      {mode === 'today' && trip.startDate ? (
        <ClientToday trip={trip} items={settled(items)} plannerName={firstName} contact={contact} />
      ) : null}

      {mode === 'trip' ? <ApproveBar approvedAt={data.approvedAt} approvedName={data.approvedName} undecided={undecided} firstName={firstName} onApprove={(on) => void approve(on)} /> : null}

      {mode === 'trip' && days.map((day, n) => {
        const list = byDay.get(day) ?? [];
        // Free days are left out: the day numbers still show where each plan falls.
        if (!list.length) return null;
        return (
          <View key={day} style={{ gap: Spacing.two }}>
            <DayHeader index={n} day={day} places={tripPlaces(list).slice(0, 3)} count={list.length} />
            {dayUnits(list, items).map((u) => {
              if (u.kind === 'plan' && !(u.picked && reopened.includes(u.item.details.choice!))) {
                return (
                  <View key={u.item.id} style={{ gap: Spacing.one }}>
                    <ItemRow item={u.item} badge={u.picked ? `✓ Your pick of ${u.picked}` : undefined} />
                    {u.picked ? (
                      <Pressable onPress={() => setReopened([...reopened, u.item.details.choice!])} hitSlop={6} style={{ paddingLeft: Spacing.three }} accessibilityRole="button">
                        <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                          See the other options
                        </ThemedText>
                      </Pressable>
                    ) : null}
                    {feedbackFor(u.item)}
                  </View>
                );
              }
              const set = u.kind === 'options' ? u.items : sets.get(u.item.details.choice!)!.filter((i) => i.day === day);
              return (
                <OptionsBox key={`o-${set[0].id}`} count={set.length} note={`${firstName} found ${set.length === 2 ? 'two' : set.length === 3 ? 'three' : set.length} good choices. Tap the one you'd like.`}>
                  {set.map((option, n) => (
                    <View key={option.id} style={{ gap: Spacing.one }}>
                      <ItemRow item={option} badge={option.details.picked ? '✓ Your pick' : `Option ${n + 1}`} />
                      <View style={{ flexDirection: 'row', gap: Spacing.three, alignItems: 'center', paddingLeft: Spacing.three, flexWrap: 'wrap' }}>
                        {option.details.picked ? (
                          <Button label="Keep this one" size="sm" onPress={() => setReopened(reopened.filter((g) => g !== option.details.choice))} />
                        ) : (
                          <Button label="Choose this" size="sm" onPress={() => void pick(option.id, true)} />
                        )}
                        <PlanFeedback
                          inline
                          feedback={data.feedback.filter((f) => f.itemId === option.id && f.kind !== 'pick')}
                          onVote={(v) => void send(option.id, { vote: v })}
                          onComment={(c) => send(option.id, { comment: c })}
                        />
                      </View>
                    </View>
                  ))}
                </OptionsBox>
              );
            })}
          </View>
        );
      })}

      {mode === 'trip' && options.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 22 }}>
            Options to consider
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Ideas that aren&apos;t on a day yet. Tell {firstName} which ones you like.
          </ThemedText>
          {options.map((item) => (
            <View key={item.id} style={{ gap: Spacing.one }}>
              <ItemRow item={item} />
              {feedbackFor(item)}
            </View>
          ))}
        </View>
      ) : null}

      {mode === 'trip' ? (
      <Card>
        <ThemedText type="smallBold">Anything else for {firstName}?</ThemedText>
        {tripNotes.map((f) => (
          <FeedbackLine key={f.id} f={f} />
        ))}
        <TextInput
          value={note}
          onChangeText={(t) => {
            setNote(t);
            setSent(false);
          }}
          multiline
          maxLength={1000}
          placeholder="Dates, budget, who's coming, things you'd love to do..."
          placeholderTextColor={theme.textSecondary}
          style={[styles.noteInput, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        />
        {planner.pro ? (
          <Pressable
            onPress={() => setShare(!share)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: share }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
            <View style={[styles.check, { borderColor: share ? Accent : theme.textSecondary, backgroundColor: share ? Accent : 'transparent' }]}>
              {share ? <ThemedText style={{ color: '#fff', fontSize: 12, lineHeight: 14, fontWeight: '800' }}>✓</ThemedText> : null}
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              {brand} can quote this as a review on their profile
            </ThemedText>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
          <Button
            label="Send note"
            disabled={!note.trim()}
            onPress={() =>
              void send(null, { comment: note, share: planner.pro && share }).then((ok) => {
                if (ok) {
                  setNote('');
                  setSent(true);
                }
              })
            }
          />
          {sent ? (
            <ThemedText type="small" themeColor="textSecondary">
              Sent to {firstName}
            </ThemedText>
          ) : null}
        </View>
      </Card>
      ) : null}

      <View style={[styles.contact, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">{brand}</ThemedText>
        <View style={styles.contactLinks}>
          {planner.contactEmail ? (
            <ContactLink label={planner.contactEmail} onPress={() => Linking.openURL(`mailto:${planner.contactEmail}?subject=${encodeURIComponent(trip.title)}`)} />
          ) : null}
          {planner.phone ? <ContactLink label={formatPhone(planner.phone) ?? planner.phone} onPress={() => Linking.openURL(phoneHref(planner.phone) ?? `tel:${planner.phone}`)} /> : null}
          {planner.website ? <ContactLink label={websiteLabel(planner.website)!} onPress={() => Linking.openURL(websiteHref(planner.website)!)} /> : null}
        </View>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Private link: only people {firstName} shares it with can see this trip.{' '}
          <Link href="/" style={{ color: theme.textSecondary, textDecorationLine: 'underline' }}>
            Made with Getmethere
          </Link>
        </ThemedText>
      </View>
    </Screen>
  );
}

/** "Happy with it? Approve the itinerary", or the approval once given (and taking it back). */
function ApproveBar({
  approvedAt,
  approvedName,
  undecided,
  firstName,
  onApprove,
}: {
  approvedAt?: string;
  approvedName?: string;
  undecided: number;
  firstName: string;
  onApprove: (on: boolean) => void;
}) {
  const theme = useTheme();
  if (approvedAt)
    return (
      <View style={[styles.approve, { backgroundColor: Accent }]}>
        <View style={{ flex: 1, gap: 2, minWidth: 200 }}>
          <ThemedText type="smallBold" style={{ color: '#ffffff', fontSize: 16 }}>
            ✓ You approved this itinerary
          </ThemedText>
          <ThemedText type="small" style={{ color: '#ffffffdd' }}>
            {approvedName ? `${approvedName}, ` : ''}
            {new Date(approvedAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}. {firstName} can go ahead and book.
          </ThemedText>
        </View>
        <Pressable onPress={() => onApprove(false)} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" style={{ color: '#ffffff', textDecorationLine: 'underline' }}>
            Take it back
          </ThemedText>
        </Pressable>
      </View>
    );
  return (
    <View style={[styles.approve, { borderWidth: 1, borderColor: theme.backgroundSelected }]}>
      <View style={{ flex: 1, gap: 2, minWidth: 200 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Happy with the plan?
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {undecided
            ? `There ${undecided === 1 ? 'is 1 choice' : `are ${undecided} choices`} to make below first. Then approve it and ${firstName} can book.`
            : `Approve it and ${firstName} knows to go ahead and book. You can still comment afterwards.`}
        </ThemedText>
      </View>
      <Button label="Approve itinerary" disabled={undecided > 0} onPress={() => onApprove(true)} />
    </View>
  );
}

function ContactLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="link">
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function FeedbackLine({ f }: { f: ClientFeedback }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      💬 {f.comment}
      {f.authorName ? <ThemedText type="small" themeColor="textSecondary" style={{ fontStyle: 'italic' }}>{`  ${f.authorName}`}</ThemedText> : null}
    </ThemedText>
  );
}

/** 👍 / 👎 and a comment box under one plan. Shows what this client already said about it. */
function PlanFeedback({
  feedback,
  onVote,
  onComment,
  inline,
}: {
  /** Beside a "Choose this" button: no indent. */
  inline?: boolean;
  feedback: ClientFeedback[];
  onVote: (v: 1 | -1 | 0) => void;
  onComment: (c: string) => Promise<boolean>;
}) {
  const theme = useTheme();
  const mine = feedback.find((f) => !f.comment)?.vote ?? 0;
  const comments = feedback.filter((f) => f.comment);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const vote = (v: 1 | -1) => (
    <Pressable
      onPress={() => onVote(mine === v ? 0 : v)}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: mine === v }}
      accessibilityLabel={v === 1 ? 'I like this' : 'Not for me'}
      style={[styles.vote, { borderColor: mine === v ? Accent : theme.backgroundSelected, backgroundColor: mine === v ? AccentTint : 'transparent' }]}>
      <ThemedText type="small" style={mine === v ? { color: '#0B5D52', fontWeight: '700' } : undefined}>
        {v === 1 ? '👍 Love it' : '👎 Not for me'}
      </ThemedText>
    </Pressable>
  );
  return (
    <View style={[styles.feedback, inline && { paddingLeft: 0, paddingBottom: 0, flexShrink: 1 }]}>
      <View style={styles.feedbackRow}>
        {vote(1)}
        {vote(-1)}
        <Pressable onPress={() => setWriting(!writing)} hitSlop={6} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary">
            💬 Comment
          </ThemedText>
        </Pressable>
      </View>
      {comments.map((f) => (
        <FeedbackLine key={f.id} f={f} />
      ))}
      {writing ? (
        <View style={{ gap: Spacing.two }}>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            autoFocus
            maxLength={1000}
            placeholder="Earlier time? Somewhere quieter? Say what you'd change."
            placeholderTextColor={theme.textSecondary}
            style={[styles.noteInput, { minHeight: 60, color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          />
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Button
              label="Send"
              disabled={!text.trim()}
              onPress={() =>
                void onComment(text).then((ok) => {
                  if (ok) {
                    setText('');
                    setWriting(false);
                  }
                })
              }
            />
            <Button label="Cancel" variant="secondary" onPress={() => setWriting(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  brandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.three,
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
  },
  brandLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexShrink: 1 },
  logo: { width: 44, height: 44 },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroDates: { color: '#ffffff', fontSize: 15, fontWeight: '600', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 32, lineHeight: 38, fontWeight: '800', ...onPhotoText },
  intro: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  nameInput: { flex: 1, minWidth: 180, borderRadius: 8, backgroundColor: '#ffffff', paddingHorizontal: Spacing.two, paddingVertical: 6, fontSize: 14 },
  noteInput: { borderWidth: 1, borderRadius: 10, padding: Spacing.two, minHeight: 80, fontSize: 14, textAlignVertical: 'top' },
  feedback: { paddingLeft: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.two },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  vote: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two + 2, paddingVertical: 4 },
  contact: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two, marginTop: Spacing.three },
  check: { width: 18, height: 18, borderRadius: 5, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  contactLinks: { flexDirection: 'row', gap: Spacing.four, flexWrap: 'wrap' },
  approve: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', borderRadius: 16, padding: Spacing.three },
});
