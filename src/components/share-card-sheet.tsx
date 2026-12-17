import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { canMakeShareImage, makeShareImage, saveOrShareImage, SHARE_SIZES, type ShareCardInput, type ShareFormat } from '@/lib/share-image';
import { canNativeShare, copyText, nativeShare } from '@/lib/share';

import { ThemedText } from './themed-text';
import { Button, ErrorText, Segmented } from './ui';

/**
 * A sheet for sharing a recap or a Year in travel: a picture made on the device (story or post size) to
 * save or post, plus the link to copy or send. `link` is null when there's nothing others could open
 * (a private trip): then only the picture is offered.
 */
export function ShareCardSheet({
  title,
  card,
  link,
  linkNote,
  fileName,
  onClose,
}: {
  title: string;
  card: ShareCardInput;
  link: string | null;
  /** A line under the link (who can open it). */
  linkNote?: string;
  fileName: string;
  onClose: () => void;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const [format, setFormat] = useState<ShareFormat>('story');
  const [preview, setPreview] = useState<{ format: ShareFormat; url: string; blob: Blob } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const canDraw = canMakeShareImage();
  const sig = JSON.stringify(card);

  useEffect(() => {
    if (!canDraw) return;
    let live = true;
    makeShareImage(card, format)
      .then((blob) => {
        if (!live) return;
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old.url);
          return { format, url: URL.createObjectURL(blob), blob };
        });
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
    // sig stands in for card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, sig, canDraw]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview.url)), [preview]);

  const ready = preview?.format === format ? preview : null;
  const size = SHARE_SIZES[format];
  const save = async () => {
    if (!ready) return;
    const how = await saveOrShareImage(ready.blob, `${fileName}-${format}.png`, title);
    if (how !== 'cancelled') setDone(how === 'shared' ? 'Shared ✓' : 'Saved ✓ Check your downloads.');
  };
  const copy = async () => {
    if (link && (await copyText(link))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.background }, edge]} onPress={(e) => e.stopPropagation()}>
          <ScrollView contentContainerStyle={{ gap: Spacing.three }}>
            <View style={styles.head}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {title}
              </ThemedText>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <ThemedText themeColor="textSecondary">✕</ThemedText>
              </Pressable>
            </View>

            {canDraw ? (
              <>
                <Segmented
                  options={(Object.keys(SHARE_SIZES) as ShareFormat[]).map((f) => ({ value: f, label: SHARE_SIZES[f].label }))}
                  value={format}
                  onChange={(f) => {
                    setFormat(f);
                    setDone(null);
                    setError(null);
                  }}
                  accessibilityLabel="Picture size"
                />
                <View style={[styles.previewBox, { backgroundColor: theme.backgroundElement, height: format === 'story' ? 460 : 400, aspectRatio: size.width / size.height }]}>
                  {ready ? (
                    <Image source={{ uri: ready.url }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel="The picture you'll share" />
                  ) : error ? null : (
                    <ActivityIndicator color={Accent} />
                  )}
                </View>
                <ErrorText message={error} />
                <View style={styles.buttons}>
                  <Button label={canNativeShare() ? 'Save or share picture' : 'Save picture'} onPress={save} disabled={!ready} />
                  {done ? (
                    <ThemedText type="small" themeColor="textSecondary" style={{ alignSelf: 'center' }}>
                      {done}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  The picture is made on this device from what you can see here. Post it as an Instagram story or anywhere you like.
                </ThemedText>
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Saving a picture works on the website for now. You can still share the link.
              </ThemedText>
            )}

            {link ? (
              <>
                <View style={[styles.linkBox, { borderColor: theme.backgroundSelected }]}>
                  <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                    {link.replace(/^https?:\/\//, '')}
                  </ThemedText>
                  <Pressable onPress={copy} hitSlop={8} accessibilityRole="button">
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      {copied ? 'Copied ✓' : 'Copy'}
                    </ThemedText>
                  </Pressable>
                </View>
                {canNativeShare() ? <Button label="Send link…" variant="secondary" onPress={() => nativeShare(title, card.title, link)} /> : null}
                {linkNote ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {linkNote}
                  </ThemedText>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: 440, maxHeight: '92%', borderRadius: 20, padding: Spacing.four },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewBox: { maxWidth: '100%', alignSelf: 'center', borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  linkBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
});
