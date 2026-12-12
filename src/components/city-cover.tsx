import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { adminCover, curatedCover, type CityCover, type CityCoverEdit } from '@/lib/city-photos';
import { resetContent, saveContent } from '@/lib/site-content';

import { EditSheet, PhotoField } from './admin-edit';
import { ThemedText } from './themed-text';
import { Button, ErrorText, Field, Row } from './ui';

/** "Photo: Eiffel Tower · Jane Doe, CC BY-SA 4.0", linking to the photo's page. */
export function CityCoverCredit({ cover }: { cover: CityCover | null }) {
  if (!cover?.credit) return null;
  const text = (
    <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }} numberOfLines={1}>
      Photo: {cover.credit}
    </ThemedText>
  );
  return cover.link ? (
    <Pressable onPress={() => Linking.openURL(cover.link!)} style={{ marginTop: -Spacing.two }}>
      {text}
    </Pressable>
  ) : (
    <View style={{ marginTop: -Spacing.two }}>{text}</View>
  );
}

/**
 * Admin: change a city's cover photo, for everyone (site_content, kind 'city'). Clearing it goes back to
 * the hand-picked landmark photo, or the one found automatically.
 */
export function CityCoverEditor({ city, current, onClose }: { city: { key: string; name: string }; current: CityCover | null; onClose: () => void }) {
  const mine = adminCover(city.key);
  const [photo, setPhoto] = useState(mine?.url ?? '');
  const [credit, setCredit] = useState(mine?.credit ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fallback = (curatedCover(city.key) ?? (current?.source !== 'admin' ? current : null))?.url;
  const label = `City photo ${city.name}`;

  const save = async () => {
    if (photo && !/^(https:\/\/|data:image\/)/.test(photo)) return setError('Photo links must start with https://');
    setBusy(true);
    setError(null);
    try {
      if (!photo) await resetContent('city', city.key, label);
      else {
        const data: CityCoverEdit = { photoUrl: photo };
        if (credit.trim()) data.credit = credit.trim();
        await saveContent('city', city.key, data, label);
      }
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <EditSheet
      title={`Photo of ${city.name}`}
      note="Shows on the city's card in Discover and at the top of its page, for everyone. Pick something people know the city by."
      onClose={onClose}>
      <PhotoField url={photo} onChange={setPhoto} folder="cities" fallback={fallback} />
      {photo ? <Field label="Photo credit (optional)" value={credit} onChangeText={setCredit} placeholder="e.g. Golden Gate Bridge · Jane Doe, CC BY-SA 4.0" /> : null}
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
      </Row>
    </EditSheet>
  );
}
