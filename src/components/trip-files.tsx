import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from 'react-native';

import { router } from 'expo-router';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Attachment, loadAttachments, pickAndUpload } from '@/lib/attachments';
import { EMAIL_IMPORT_PLANS, FileReadError, importForFile, loadAutoRead, readFileWithAi, setAutoRead, type EmailImport } from '@/lib/email-import';
import { formatDay } from '@/lib/dates';
import { itemTime } from '@/lib/item-types';
import { formatMb, STORAGE_MB } from '@/lib/plans';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';
import type { ItineraryItem, Trip } from '@/lib/types';

import { FileTiles } from './item-attachments';
import { ItemIcon } from './item-icon';
import { ThemedText } from './themed-text';

/**
 * Every file on the trip in one place: trip-wide documents (insurance, rail passes, booking confirmations)
 * that belong to no plan, then the tickets and bookings attached to each plan, in trip order.
 * Planners only, like all attachments: never shown on public trips and never copied with the trip.
 *
 * Trip documents can be read with AI (Explorer and up, Travel credits): the bookings in them become plans to
 * check and add, on the same card as forwarded emails (api/file-read.ts). "Read new uploads with AI" does it
 * for every new upload on this trip. No passports or IDs: those are pointed to Travel documents instead.
 */
export function TripFiles({
  trip,
  items,
  days,
  attachments,
  onOpen,
  imports,
  onImportsChanged,
}: {
  trip: Trip;
  items: ItineraryItem[];
  days: string[];
  attachments: Attachment[];
  onOpen: (item: ItineraryItem) => void;
  /** The trip's imports (emails and files read with AI), to show each file's state. */
  imports: EmailImport[];
  /** Reload them after a read. */
  onImportsChanged: () => void;
}) {
  const theme = useTheme();
  const owner = useStore(selectUser(trip.ownerId));
  const me = useStore(selectCurrentUser);
  const canRead = !!me && EMAIL_IMPORT_PLANS.includes(me.plan);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<string[]>([]);
  const [readNotes, setReadNotes] = useState<Record<string, string>>({});
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    if (!canRead) return;
    let live = true;
    void loadAutoRead().then((list) => live && setAuto(list.includes(trip.id)));
    return () => {
      live = false;
    };
  }, [canRead, trip.id]);

  const read = async (a: Attachment) => {
    setError(null);
    setReading((r) => [...r, a.id]);
    try {
      const done = await readFileWithAi(a.id);
      setReadNotes((n) => ({ ...n, [a.id]: done.idDocument ? 'id' : done.status === 'not_travel' ? 'none' : '' }));
      // It may have a clearer name now.
      if (done.renamed) void loadAttachments(trip.id);
    } catch (e) {
      setError(e instanceof FileReadError || e instanceof Error ? `${a.name}: ${e.message}` : 'Something went wrong.');
    } finally {
      setReading((r) => r.filter((id) => id !== a.id));
      onImportsChanged();
    }
  };

  const toggleAuto = async (on: boolean) => {
    setAuto(on);
    try {
      await setAutoRead(trip.id, on);
    } catch (e) {
      setAuto(!on);
      setError((e as Error).message);
    }
  };

  const tripFiles = attachments.filter((a) => !a.itemId);
  const withFiles = items
    .map((item) => ({ item, files: attachments.filter((a) => a.itemId === item.id) }))
    .filter((g) => g.files.length)
    .sort((a, b) => `${a.item.day ?? '9999'}${itemTime(a.item)}`.localeCompare(`${b.item.day ?? '9999'}${itemTime(b.item)}`));

  const add = async () => {
    setError(null);
    setBusy(true);
    try {
      const added = await pickAndUpload(trip.id, null);
      setBusy(false);
      if (auto && canRead) for (const a of added) await read(a);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const when = (item: ItineraryItem) =>
    item.day ? `${days.includes(item.day) ? `Day ${days.indexOf(item.day) + 1} · ` : ''}${formatDay(item.day)}` : 'Idea';

  return (
    <View style={{ gap: Spacing.five }}>
      <View style={{ gap: Spacing.two }}>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="smallBold" style={styles.heading}>
              Trip documents
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Insurance, rail passes, booking confirmations and anything else for the whole trip.
            </ThemedText>
          </View>
          <Pressable
            onPress={add}
            disabled={busy}
            hitSlop={6}
            accessibilityRole="button"
            style={[styles.addButton, { borderColor: theme.backgroundSelected }]}>
            {busy ? (
              <ActivityIndicator size="small" />
            ) : (
              <ThemedText type="small" style={{ fontWeight: '700', color: theme.text }}>
                + Add files
              </ThemedText>
            )}
          </Pressable>
        </View>
        <AiReadRow canRead={canRead} auto={auto} onAuto={toggleAuto} />
        {tripFiles.length ? (
          <FileTiles
            attachments={tripFiles}
            below={(a) => (
              <FileAiState
                state={reading.includes(a.id) ? 'reading' : stateFor(importForFile(imports, a.id), readNotes[a.id])}
                canRead={canRead}
                onRead={() => void read(a)}
              />
            )}
          />
        ) : (
          <Pressable
            onPress={add}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.empty, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary">
              No trip documents yet. Add PDFs or photos, up to 10 MB each.
            </ThemedText>
          </Pressable>
        )}
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>

      <View style={{ gap: Spacing.three }}>
        <View style={{ gap: 2 }}>
          <ThemedText type="smallBold" style={styles.heading}>
            Tickets & bookings
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {withFiles.length
              ? 'Files attached to plans on this trip.'
              : 'Nothing attached to a plan yet. Add boarding passes and confirmations with the paperclip on any plan.'}
          </ThemedText>
        </View>
        {withFiles.map(({ item, files }) => (
          <View key={item.id} style={[styles.group, { borderColor: theme.backgroundSelected }]}>
            <Pressable onPress={() => onOpen(item)} style={styles.itemRow} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`}>
              <View style={[styles.icon, { backgroundColor: AccentTint }]}>
                <ItemIcon item={item} size={14} />
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText type="small" numberOfLines={1} style={{ fontWeight: '600' }}>
                  {item.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {when(item)} · {files.length === 1 ? '1 file' : `${files.length} files`}
                </ThemedText>
              </View>
            </Pressable>
            <FileTiles attachments={files} />
          </View>
        ))}
      </View>

      <StorageMeter
        usedMb={attachments.reduce((n, a) => n + (a.size ?? 0), 0) / (1024 * 1024)}
        capMb={STORAGE_MB[owner?.plan ?? 'free']}
        trackColor={theme.backgroundSelected}
      />

      <ThemedText type="small" themeColor="textSecondary">
        Only people planning this trip can see these files, even if the trip is public. Copies of the trip don’t include them.
      </ThemedText>
    </View>
  );
}

type AiState = 'reading' | 'unread' | 'ready' | 'added' | 'none' | 'id' | 'retry';

/** Where a file stands with AI, from its newest import. */
function stateFor(imp: EmailImport | undefined, note: string | undefined): AiState {
  if (!imp) return note === 'id' ? 'id' : note === 'none' ? 'none' : 'unread';
  if (imp.files.some((f) => f.idDocument)) return 'id';
  if (imp.status === 'processing') return 'reading';
  if (imp.status === 'ready') return 'ready';
  if (imp.status === 'done') return 'added';
  if (imp.status === 'not_travel') return 'none';
  return 'retry';
}

/** Under each trip document: Read with AI, or what the AI made of it. */
function FileAiState({ state, canRead, onRead }: { state: AiState; canRead: boolean; onRead: () => void }) {
  if (state === 'reading')
    return (
      <View style={styles.aiState}>
        <ActivityIndicator size="small" color={Accent} />
        <ThemedText type="small" themeColor="textSecondary" style={styles.aiText}>
          Reading…
        </ThemedText>
      </View>
    );
  if (state === 'ready')
    return (
      <ThemedText type="small" style={[styles.aiText, { color: Accent, fontWeight: '600' }]}>
        Plans found ↑ add them above
      </ThemedText>
    );
  if (state === 'added')
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.aiText}>
        ✓ Read
      </ThemedText>
    );
  if (state === 'none')
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.aiText}>
        No booking found
      </ThemedText>
    );
  if (state === 'id')
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.aiText}>
        Looks like an ID.{' '}
        <ThemedText type="small" style={[styles.aiText, { color: Accent, fontWeight: '600' }]} onPress={() => router.push('/settings/travel')}>
          Travel documents →
        </ThemedText>
      </ThemedText>
    );
  if (!canRead) return null;
  return (
    <Pressable onPress={onRead} hitSlop={4} accessibilityRole="button" accessibilityLabel="Read with AI">
      <ThemedText type="small" style={[styles.aiText, { color: Accent, fontWeight: '700' }]}>
        ✨ {state === 'retry' ? 'Try again' : 'Read with AI'}
      </ThemedText>
    </Pressable>
  );
}

/** The trip's "Read new uploads with AI" switch, or what it takes to get it. */
function AiReadRow({ canRead, auto, onAuto }: { canRead: boolean; auto: boolean; onAuto: (on: boolean) => void }) {
  const theme = useTheme();
  return (
    // One column: the words, then the switch on its own line with its label beside it (no narrow side
    // column squeezing the text on phones).
    <View style={[styles.aiRow, { backgroundColor: theme.backgroundElement }]}>
      <View style={{ gap: 2 }}>
        <ThemedText type="small" style={{ fontWeight: '700' }}>
          ✨ Turn tickets into plans
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {canRead
            ? 'Upload an e-ticket, boarding pass or booking confirmation (a PDF, photo or screenshot) and AI finds the plans in it for you to check and add. Each read uses a few Travel credits.'
            : 'With Explorer and up, AI reads e-tickets, confirmations and screenshots you upload and turns them into plans.'}{' '}
          {canRead ? null : (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} onPress={() => router.push('/pricing')}>
              See plans →
            </ThemedText>
          )}
        </ThemedText>
      </View>
      {canRead ? (
        <View style={styles.aiSwitch}>
          <Switch value={auto} onValueChange={onAuto} trackColor={{ true: Accent, false: theme.backgroundSelected }} accessibilityLabel="Read new uploads with AI" />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            Read new uploads automatically
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  aiRow: { gap: Spacing.two, borderRadius: 12, padding: Spacing.three },
  aiSwitch: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  aiState: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  aiText: { fontSize: 12, lineHeight: 16 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  heading: { fontSize: 16 },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  addButton: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.one, minHeight: 30, justifyContent: 'center' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, padding: Spacing.four, alignItems: 'center' },
  group: { gap: Spacing.two, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  icon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});

/** "12 MB of 50 MB used": file space comes with the trip owner's plan (trip-storage-limits.sql enforces it). */
function StorageMeter({ usedMb, capMb, trackColor }: { usedMb: number; capMb: number; trackColor: string }) {
  const share = Math.min(1, usedMb / capMb);
  const near = share >= 0.8;
  return (
    <View style={{ gap: 6 }}>
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <View style={[styles.fill, { width: `${Math.max(2, share * 100)}%`, backgroundColor: near ? '#D97706' : Accent }]} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatMb(usedMb)} of {formatMb(capMb)} used on this trip.{' '}
        {near ? (
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} onPress={() => router.push('/pricing')}>
            More room on bigger plans →
          </ThemedText>
        ) : null}
      </ThemedText>
    </View>
  );
}
