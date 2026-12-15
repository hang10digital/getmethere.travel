import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ALBUM_LABEL, ALBUM_URL_LIMIT, albumKind } from '@/lib/trip-album';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { SideCard } from './trip-overview';
import { Button } from './ui';

/**
 * "Trip photos": the trip's shared album link (Google Photos, iCloud, anything https). Only people on
 * the trip see it. Planners and contributors add, change or remove the link; everyone else just opens it.
 * We never fetch the album, so there's nothing to pay for and nothing to leak.
 */
export function TripAlbumCard({
  url,
  canEdit,
  onSave,
  onRemove,
  onError,
}: {
  url: string | null;
  canEdit: boolean;
  onSave: (input: string) => Promise<void>;
  onRemove: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  if (!url && !canEdit) return null;

  const save = async () => {
    setBusy(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const form = (
    <View style={{ gap: Spacing.two }}>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        placeholder="Paste a Google Photos or iCloud album link"
        placeholderTextColor={theme.textSecondary}
        maxLength={ALBUM_URL_LIMIT}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel="Album link"
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      <View style={styles.row}>
        <Button label={busy ? 'Saving…' : 'Save link'} onPress={save} disabled={busy || !draft.trim()} />
        <Button label="Cancel" variant="secondary" onPress={() => setEditing(false)} />
      </View>
    </View>
  );

  return (
    <SideCard id="album" title="Trip photos">
      {editing ? (
        form
      ) : url ? (
        <View style={{ gap: Spacing.two }}>
          <Pressable
            onPress={() => Linking.openURL(url)}
            accessibilityRole="link"
            accessibilityLabel={`Open the ${ALBUM_LABEL[albumKind(url)]}`}
            style={({ pressed }) => [styles.tile, { backgroundColor: theme.backgroundElement }, pressed && { opacity: 0.8 }]}>
            <View style={[styles.icon, { backgroundColor: theme.background }]}>
              <LineIcon name="image" color={Accent} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold">{ALBUM_LABEL[albumKind(url)]}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {url.replace(/^https:\/\//, '')}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Open ↗
            </ThemedText>
          </Pressable>
          {canEdit ? (
            <View style={styles.row}>
              <Pressable
                hitSlop={8}
                accessibilityRole="button"
                onPress={() => {
                  setDraft(url);
                  setEditing(true);
                }}>
                <ThemedText type="small" themeColor="textSecondary">
                  Change link
                </ThemedText>
              </Pressable>
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => onRemove().catch((e: Error) => onError(e.message))}>
                <ThemedText type="small" themeColor="textSecondary">
                  Remove
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Make a shared album in Google Photos or iCloud, then paste its link so everyone on the trip can see and add photos. Only people on this trip see it.
          </ThemedText>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => {
              setDraft('');
              setEditing(true);
            }}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              + Add album link
            </ThemedText>
          </Pressable>
        </View>
      )}
    </SideCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 14, padding: Spacing.three },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 15 },
});
