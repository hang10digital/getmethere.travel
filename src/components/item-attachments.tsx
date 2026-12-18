import { Image } from '@/components/image';
import * as WebBrowser from 'expo-web-browser';
import { createElement, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Attachment, attachmentUrl, isPdf, pickAndAttach, removeAttachment, useAttachmentUrl } from '@/lib/attachments';
import type { ItineraryItem } from '@/lib/types';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/** Adding a ticket or file to an item: the paperclip in the card's action row. */
export function useAttach(item: ItineraryItem) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const add = async () => {
    setError(null);
    setBusy(true);
    try {
      await pickAndAttach(item.tripId, item.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { add, busy, error };
}

/**
 * Tickets and files on an item, shown inside its expanded card. Only rendered for the trip's planners:
 * these never appear on public trip pages. Tap one to open it full screen. Adding is the paperclip.
 */
export function ItemAttachments({ attachments }: { attachments: Attachment[] }) {
  if (!attachments.length) return null;
  return (
    <View style={styles.section}>
      <ThemedText type="small" themeColor="textSecondary">
        Tickets & files · only people planning this trip can see these
      </ThemedText>
      <FileTiles attachments={attachments} />
    </View>
  );
}

/** A row of file tiles; tap one to open it full screen, with arrows between the files in this row. */
export function FileTiles({ attachments, below }: { attachments: Attachment[]; below?: (a: Attachment) => ReactNode }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (!attachments.length) return null;
  return (
    <>
      <View style={styles.tiles}>
        {attachments.map((a, i) =>
          below ? (
            <View key={a.id} style={styles.tileWithBelow}>
              <AttachmentTile attachment={a} onPress={() => setOpenIndex(i)} />
              {below(a)}
            </View>
          ) : (
            <AttachmentTile key={a.id} attachment={a} onPress={() => setOpenIndex(i)} />
          ),
        )}
      </View>
      {openIndex !== null && (
        <AttachmentViewer
          attachments={attachments}
          index={Math.min(openIndex, attachments.length - 1)}
          onIndex={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  );
}

function AttachmentTile({ attachment, onPress }: { attachment: Attachment; onPress: () => void }) {
  const theme = useTheme();
  const pdf = isPdf(attachment);
  const url = useAttachmentUrl(pdf ? undefined : attachment);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${attachment.name}`}
      style={[styles.tile, { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected }]}>
      {pdf ? (
        <View style={styles.tileIcon}>
          <ThemedText style={{ fontSize: 26, lineHeight: 32 }}>📄</ThemedText>
          <ThemedText type="small" style={styles.pdfLabel}>
            PDF
          </ThemedText>
        </View>
      ) : url ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <View style={styles.tileIcon}>
          <ActivityIndicator size="small" color={Accent} />
        </View>
      )}
      <View style={styles.tileName}>
        <ThemedText type="small" numberOfLines={1} style={styles.tileNameText}>
          {attachment.name}
        </ThemedText>
      </View>
    </Pressable>
  );
}

/** Full screen: the ticket big and bright enough to scan at a gate, with arrows between an item's files. */
function AttachmentViewer({
  attachments,
  index,
  onIndex,
  onClose,
}: {
  attachments: Attachment[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const a = attachments[index];
  const url = useAttachmentUrl(a);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdf = isPdf(a);

  const go = (i: number) => {
    setConfirming(false);
    setError(null);
    onIndex(i);
  };

  const openOutside = async () => {
    try {
      const link = await attachmentUrl(a);
      if (Platform.OS === 'web') window.open(link, '_blank', 'noopener');
      else await WebBrowser.openBrowserAsync(link);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async () => {
    if (!confirming) return setConfirming(true);
    try {
      await removeAttachment(a);
      setConfirming(false);
      if (attachments.length <= 1) onClose();
      else go(Math.max(0, index - 1));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {/* Close is a round button on its own; Open is the one filled button; Remove is quiet and red. */}
        <View style={styles.bar}>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
            <LineIcon name="x" color="#ffffff" size={18} />
          </Pressable>
          <ThemedText style={[styles.barText, styles.barTitle]} numberOfLines={1}>
            {a.name}
            {attachments.length > 1 ? `  ·  ${index + 1} of ${attachments.length}` : ''}
          </ThemedText>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={openOutside}
            accessibilityRole="button"
            accessibilityLabel={Platform.OS === 'web' ? 'Open in a new tab' : 'Open'}
            style={({ pressed }) => [styles.pill, styles.openPill, pressed && { opacity: 0.85 }]}>
            <ThemedText style={[styles.pillText, { color: '#111111' }]}>{Platform.OS === 'web' ? 'Open in new tab ↗' : 'Open ↗'}</ThemedText>
          </Pressable>
          <Pressable
            onPress={remove}
            accessibilityRole="button"
            style={({ pressed }) => [styles.pill, styles.removePill, confirming && styles.removeConfirm, pressed && { opacity: 0.85 }]}>
            <LineIcon name="trash" color={confirming ? '#ffffff' : '#FF8A8A'} size={15} />
            <ThemedText style={[styles.pillText, { color: confirming ? '#ffffff' : '#FF8A8A' }]}>
              {confirming ? 'Tap again to remove' : 'Remove'}
            </ThemedText>
          </Pressable>
        </View>

        <View style={styles.stage}>
          {!url ? (
            <ActivityIndicator color="#ffffff" />
          ) : pdf ? (
            inlinePdf ? (
              createElement('iframe', { src: url, title: a.name, style: { border: 0, width: '100%', height: '100%', background: '#ffffff' } })
            ) : (
              <Pressable onPress={openOutside} style={styles.pdfOpen} accessibilityRole="button">
                <ThemedText style={{ fontSize: 56, lineHeight: 64 }}>📄</ThemedText>
                <View style={[styles.pill, styles.openPill]}>
                  <ThemedText style={[styles.pillText, { color: '#111111' }]}>Open the PDF ↗</ThemedText>
                </View>
              </Pressable>
            )
          ) : (
            <Image source={{ uri: url }} style={styles.full} contentFit="contain" accessibilityLabel={a.name} />
          )}
          {attachments.length > 1 && (
            <>
              <Arrow side="left" disabled={index === 0} onPress={() => go(index - 1)} />
              <Arrow side="right" disabled={index === attachments.length - 1} onPress={() => go(index + 1)} />
            </>
          )}
        </View>
        {error ? <ThemedText style={[styles.barText, { color: '#FF6B6B', padding: Spacing.three }]}>{error}</ThemedText> : null}
      </View>
    </Modal>
  );
}

function Arrow({ side, disabled, onPress }: { side: 'left' | 'right'; disabled: boolean; onPress: () => void }) {
  if (disabled) return null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={side === 'left' ? 'Previous file' : 'Next file'}
      style={[styles.arrow, side === 'left' ? { left: Spacing.two } : { right: Spacing.two }]}>
      <ThemedText style={styles.arrowText}>{side === 'left' ? '‹' : '›'}</ThemedText>
    </Pressable>
  );
}

/**
 * Desktop browsers show PDFs inline. Phone browsers mostly don't (Android shows nothing in a frame,
 * iOS only the first page), so on touch screens a PDF opens in the browser's own viewer instead.
 */
const inlinePdf = Platform.OS === 'web' && typeof navigator !== 'undefined' && !(navigator.maxTouchPoints > 0);

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tileWithBelow: { width: 96, gap: 4 },
  tile: { width: 96, height: 96, borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tileIcon: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 18 },
  pdfLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: Accent },
  tileName: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 6, paddingVertical: 2 },
  tileNameText: { color: '#ffffff', fontSize: 11, lineHeight: 15 },
  viewer: { flex: 1, backgroundColor: '#000000' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  barText: { color: '#ffffff', fontSize: 15, lineHeight: 22 },
  barTitle: { flex: 1, fontWeight: '600' },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: Spacing.three, height: 36 },
  pillText: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  openPill: { backgroundColor: '#ffffff' },
  removePill: { borderWidth: 1, borderColor: 'rgba(255,138,138,0.5)', marginLeft: 'auto' },
  removeConfirm: { backgroundColor: '#D64545', borderColor: '#D64545' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  full: { width: '100%', height: '100%' },
  pdfOpen: { alignItems: 'center', gap: Spacing.two, padding: Spacing.four },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { color: '#ffffff', fontSize: 34, lineHeight: 40 },
});
