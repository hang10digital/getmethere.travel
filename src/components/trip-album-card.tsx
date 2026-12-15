import { useState } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { ALBUM_URL_LIMIT } from '@/lib/trip-album';

import { ThemedText } from './themed-text';
import { Button, Card, Field } from './ui';

/**
 * Trip settings: where the shared photo album link is saved. Once it is, "Trip photos" appears in
 * Trip tools for everyone on the trip. Only people on the trip ever see the link.
 */
export function TripAlbumSetting({
  url,
  onSave,
  onRemove,
  onError,
}: {
  url: string | null;
  onSave: (input: string) => Promise<void>;
  onRemove: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const value = draft ?? url ?? '';
  const changed = draft !== null && draft.trim() !== (url ?? '');

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      setDraft(null);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <Field
        label="Photo album link"
        value={value}
        onChangeText={setDraft}
        maxLength={ALBUM_URL_LIMIT}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="https://photos.app.goo.gl/…"
      />
      <ThemedText type="small" themeColor="textSecondary">
        A Google Photos or iCloud shared album. Everyone on the trip gets a Trip photos link in Trip tools.
      </ThemedText>
      {changed || url ? (
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {changed ? <Button label={busy ? 'Saving…' : 'Save link'} onPress={() => run(() => onSave(value))} disabled={busy || !value.trim()} /> : null}
          {url && !changed ? <Button label="Remove link" variant="secondary" onPress={() => run(onRemove)} disabled={busy} /> : null}
        </View>
      ) : null}
    </Card>
  );
}
