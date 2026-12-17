import { Link, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Accent, Danger, Spacing } from '@/constants/theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { useTheme } from '@/hooks/use-theme';
import { loadFriends } from '@/lib/api';
import { LIMITS } from '@/lib/limits';
import { openConversation, REPORT_REASONS, report, setBlocked, useInbox, type ReportReason } from '@/lib/messages';
import { friendStatus, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

import { LineIcon } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';
import { Button, CharCount, Chip, ErrorText } from './ui';

/** 💬 in the header with the unread count. Goes to /messages. */
export function MessagesButton({ userId, size = 21 }: { userId: string; size?: number }) {
  const theme = useTheme();
  const { unread } = useInbox(userId);
  return (
    <Link href="/messages" asChild>
      <Pressable
        hitSlop={8}
        accessibilityRole="link"
        accessibilityLabel={unread ? `Messages, ${unread} unread` : 'Messages'}
        style={styles.iconButton}
        {...({ title: 'Messages' } as object)}>
        <LineIcon name="chat" color={theme.text} size={size} />
        {unread ? (
          <View style={[styles.count, { borderColor: theme.backgroundElement }]}>
            <ThemedText style={styles.countText}>{unread > 9 ? '9+' : unread}</ThemedText>
          </View>
        ) : null}
      </Pressable>
    </Link>
  );
}

/** Opens your conversation with someone (travel friends only) and goes there. */
export async function goToChat(otherId: string) {
  const id = await openConversation(otherId);
  router.push(`/messages/${id}`);
}

/**
 * "Message" on a travel friend's profile. Only shows for travel friends: messages are friends-only, so there's
 * nothing to show strangers (they see "+ Travel friend" instead).
 */
export function MessageButton({ userId, onError, compact }: { userId: string; onError?: (m: string) => void; compact?: boolean }) {
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const [busy, setBusy] = useState(false);
  if (!me || me.id === userId || friendStatus(friendships, me.id, userId) !== 'friends') return null;
  const go = async () => {
    setBusy(true);
    try {
      await goToChat(userId);
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (compact)
    return (
      <Pressable onPress={go} disabled={busy} hitSlop={6} accessibilityRole="button" accessibilityLabel="Message">
        <ThemedText type="small" style={{ color: Accent, fontWeight: '600', fontSize: 12 }}>
          Message
        </ThemedText>
      </Pressable>
    );
  return <Button label="Message" size="sm" variant="secondary" onPress={go} disabled={busy} />;
}

/** A sheet from the bottom on phones, a box in the middle on wider screens. Swipe down to close. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const phone = useWindowDimensions().width < 600;
  const swipe = useSwipeDown(onClose, phone);
  return (
    <Modal transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={onClose} accessibilityLabel="Close">
        <Pressable ref={swipe} style={[styles.sheet, phone && styles.sheetPhone, { backgroundColor: theme.background }, edge]} onPress={(e) => e.stopPropagation()}>
          {phone ? <SheetGrab onClose={onClose} /> : null}
          <ScrollView contentContainerStyle={{ gap: Spacing.three }} keyboardShouldPersistTaps="handled">
            <View style={styles.head}>
              <ThemedText type="smallBold" style={{ fontSize: 18, flexShrink: 1 }}>
                {title}
              </ThemedText>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <LineIcon name="x" color={theme.textSecondary} size={20} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** One tappable line in an actions sheet. */
export function SheetAction({ icon, label, note, danger, onPress }: { icon: Parameters<typeof LineIcon>[0]['name']; label: string; note?: string; danger?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.backgroundElement }]}>
      <LineIcon name={icon} color={danger ? Danger : theme.text} size={20} />
      <View style={{ flex: 1, gap: 1 }}>
        <ThemedText style={{ fontSize: 15, fontWeight: '600', color: danger ? Danger : theme.text }}>{label}</ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
            {note}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * Report a message or a person. Pick a reason, add a note if you like, and block them too (on by default).
 * Reports go to Admin → Safety; a copy of a reported message is kept for the admin, who can't read anything else.
 */
export function ReportSheet({
  kind,
  targetId,
  person,
  excerpt,
  onClose,
  onDone,
}: {
  kind: 'message' | 'person';
  targetId: string;
  person: Pick<User, 'id' | 'name'>;
  /** The message being reported, shown so they know what they're sending. */
  excerpt?: string;
  onClose: () => void;
  onDone: (blocked: boolean) => void;
}) {
  const theme = useTheme();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = person.name.split(' ')[0] || 'them';
  const send = async () => {
    if (!reason) return;
    setBusy(true);
    setError(null);
    try {
      await report(kind, targetId, reason, note, block, person.id);
      // Blocking ends the travel friendship: refresh it so profiles and pickers agree.
      if (block) void loadFriends().catch(() => undefined);
      onDone(block);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <Sheet title={kind === 'message' ? 'Report this message' : `Report ${first}`} onClose={onClose}>
      {excerpt ? (
        <View style={[styles.quote, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" numberOfLines={4}>
            {excerpt}
          </ThemedText>
        </View>
      ) : null}
      <ThemedText type="smallBold">What&apos;s wrong?</ThemedText>
      <View style={styles.chips}>
        {REPORT_REASONS.map((r) => (
          <Chip key={r.id} label={r.label} selected={reason === r.id} onPress={() => setReason(r.id)} />
        ))}
      </View>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Anything else we should know? (optional)"
        placeholderTextColor={theme.textSecondary}
        multiline
        maxLength={LIMITS.reportNote}
        style={[styles.note, { color: theme.text, borderColor: theme.backgroundSelected }]}
        accessibilityLabel="Note"
      />
      {note.length > LIMITS.reportNote * 0.8 ? <CharCount value={note} max={LIMITS.reportNote} /> : null}
      <Pressable onPress={() => setBlock((b) => !b)} accessibilityRole="checkbox" accessibilityState={{ checked: block }} style={styles.checkRow}>
        <View style={[styles.box, { borderColor: block ? Accent : theme.textSecondary, backgroundColor: block ? Accent : 'transparent' }]}>
          {block ? <ThemedText style={styles.tick}>✓</ThemedText> : null}
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText style={{ fontSize: 15 }}>Also block {first}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            You stop being travel friends and can&apos;t message each other.
          </ThemedText>
        </View>
      </Pressable>
      <ThemedText type="small" themeColor="textSecondary">
        {first} won&apos;t know you reported them. Our team only sees what you report, never your other messages.
      </ThemedText>
      <ErrorText message={error} />
      <Button label="Send report" block onPress={send} disabled={!reason || busy} />
    </Sheet>
  );
}

/** Block (or unblock) someone, asking once first. */
export function BlockSheet({ person, blocked, onClose, onDone }: { person: Pick<User, 'id' | 'name'>; blocked: boolean; onClose: () => void; onDone: (blocked: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = person.name.split(' ')[0] || 'them';
  const act = async () => {
    setBusy(true);
    setError(null);
    try {
      await setBlocked(person.id, !blocked);
      void loadFriends().catch(() => undefined);
      onDone(!blocked);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <Sheet title={blocked ? `Unblock ${first}?` : `Block ${first}?`} onClose={onClose}>
      <ThemedText style={{ fontSize: 15, lineHeight: 22 }}>
        {blocked
          ? `You'll see your chat with ${first} again. To message each other you'll need to be travel friends again.`
          : `You'll stop being travel friends, neither of you can message the other, and your chat is hidden. ${first} isn't told. You can unblock them any time from their profile.`}
      </ThemedText>
      <ErrorText message={error} />
      <Button label={blocked ? 'Unblock' : 'Block'} variant={blocked ? 'primary' : 'danger'} block onPress={act} disabled={busy} />
    </Sheet>
  );
}

/**
 * ⋯ on someone's profile: Report and Block / Unblock. Hidden on your own profile and when signed out.
 */
export function PersonSafetyMenu({ person }: { person: User }) {
  const theme = useTheme();
  const me = useStore(selectCurrentUser);
  const { blocked: blockedList } = useInbox(me?.id);
  const [sheet, setSheet] = useState<null | 'menu' | 'report' | 'block'>(null);
  const [notice, setNotice] = useState<string | null>(null);
  if (!me || me.id === person.id) return null;
  const blocked = blockedList.includes(person.id);
  const first = person.name.split(' ')[0];
  return (
    <>
      <Pressable
        onPress={() => setSheet('menu')}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`More about ${first}`}
        style={({ pressed }) => [styles.round, { borderColor: theme.textSecondary + '66' }, pressed && { backgroundColor: theme.backgroundElement }]}>
        <ThemedText style={{ fontSize: 16, lineHeight: 18, color: theme.text }}>⋯</ThemedText>
      </Pressable>
      {notice ? (
        <ThemedText type="small" themeColor="textSecondary">
          {notice}
        </ThemedText>
      ) : null}
      {sheet === 'menu' ? (
        <Sheet title={person.name} onClose={() => setSheet(null)}>
          <View>
            <SheetAction icon="info" label={`Report ${first}`} note="Spam, a fake account, or something that isn't right." onPress={() => setSheet('report')} />
            <SheetAction
              icon="lock"
              danger={!blocked}
              label={blocked ? `Unblock ${first}` : `Block ${first}`}
              note={blocked ? undefined : 'Ends your travel friendship and stops messages both ways.'}
              onPress={() => setSheet('block')}
            />
          </View>
        </Sheet>
      ) : null}
      {sheet === 'report' ? (
        <ReportSheet
          kind="person"
          targetId={person.id}
          person={person}
          onClose={() => setSheet(null)}
          onDone={(b) => {
            setSheet(null);
            setNotice(b ? `Thanks. We've got your report and ${first} is blocked.` : "Thanks. We've got your report.");
          }}
        />
      ) : null}
      {sheet === 'block' ? (
        <BlockSheet
          person={person}
          blocked={blocked}
          onClose={() => setSheet(null)}
          onDone={(b) => {
            setSheet(null);
            setNotice(b ? `${first} is blocked.` : `${first} is unblocked.`);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  iconButton: { position: 'relative', padding: 2 },
  count: {
    position: 'absolute',
    top: -6,
    right: -9,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#E5484D',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { color: '#ffffff', fontSize: 10, lineHeight: 12, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  backdropPhone: { justifyContent: 'flex-end', padding: 0 },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '90%', borderRadius: 20, padding: Spacing.four },
  sheetPhone: { maxWidth: undefined, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingTop: Spacing.two, paddingBottom: Spacing.five },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three, paddingHorizontal: Spacing.two, borderRadius: 12 },
  quote: { borderRadius: 12, padding: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  note: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 72, fontSize: 15, textAlignVertical: 'top', outlineStyle: 'none' } as object,
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tick: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '700' },
  round: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
