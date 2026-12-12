import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { submitPlacePhoto, type PlaceToRemember } from '@/lib/api';
import { pickAndUploadPhoto } from '@/lib/photos';
import { selectCurrentUser, useStore } from '@/lib/store';

import { EditSheet } from './admin-edit';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field, Row } from './ui';

/**
 * "Add a photo" on a place page, for travellers who took one and for the place's owner or manager.
 * Photos we store ourselves cost nothing per view (unlike Google's), and these are the real place. Each
 * one waits for an admin to approve it, and is credited to the name the person gives.
 */
export function AddPlacePhoto({ place, hasPhoto }: { place: Omit<PlaceToRemember, 'googlePlaceId'>; hasPhoto: boolean }) {
  const user = useStore(selectCurrentUser);
  const [open, setOpen] = useState<null | 'traveller' | 'owner'>(null);
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Thanks! Your photo will show here once we&apos;ve checked it.
      </ThemedText>
    );
  }
  return (
    <>
      <Row style={{ alignItems: 'center' }}>
        <Pressable onPress={() => (user ? setOpen('traveller') : router.push('/sign-in'))} hitSlop={6} accessibilityRole="button">
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            📷 {hasPhoto ? 'Add your photo' : 'Have a photo of this place? Add it'}
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => (user ? setOpen('owner') : router.push('/sign-in'))} hitSlop={6} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary">
            Is this your place? Add your photos
          </ThemedText>
        </Pressable>
      </Row>
      {open ? (
        <AddPhotoSheet place={place} startAs={open} defaultName={user?.name ?? ''} onClose={() => setOpen(null)} onSent={() => setSent(true)} />
      ) : null}
    </>
  );
}

function AddPhotoSheet({
  place,
  startAs,
  defaultName,
  onClose,
  onSent,
}: {
  place: Omit<PlaceToRemember, 'googlePlaceId'>;
  startAs: 'traveller' | 'owner';
  defaultName: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const theme = useTheme();
  const [url, setUrl] = useState<string | null>(null);
  const [role, setRole] = useState<'traveller' | 'owner'>(startAs);
  const [credit, setCredit] = useState(startAs === 'owner' ? place.name : defaultName);
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    setBusy(true);
    setError(null);
    try {
      const got = await pickAndUploadPhoto('places');
      if (got) setUrl(got);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const send = async () => {
    if (!url) return setError('Choose a photo first.');
    if (!rights) return setError(role === 'owner' ? 'Please confirm you can share this photo.' : 'Please confirm you took this photo.');
    setBusy(true);
    setError(null);
    try {
      await submitPlacePhoto(place, url, role, credit || (role === 'owner' ? place.name : ''));
      onSent();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditSheet
      kicker="ADD A PHOTO"
      title={place.name}
      note="A clear, wide photo of the place itself works best: the outside, the room, the view. We check every photo before it shows."
      onClose={onClose}>
      <Row>
        <Chip label="I took this photo" selected={role === 'traveller'} onPress={() => setRole('traveller')} />
        <Chip label="This is my place" selected={role === 'owner'} onPress={() => setRole('owner')} />
      </Row>
      <View style={[styles.preview, { backgroundColor: theme.backgroundElement }]}>
        {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      </View>
      <Button label={url ? 'Choose another photo' : 'Choose a photo'} variant="secondary" onPress={pick} disabled={busy} />
      <Field
        label={role === 'owner' ? 'Credit (your business or photographer)' : 'Credit (your name)'}
        value={credit}
        onChangeText={setCredit}
        maxLength={120}
        placeholder={role === 'owner' ? place.name : 'Your name'}
      />
      <Pressable onPress={() => setRights(!rights)} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: rights }}>
        <ThemedText>{rights ? '☑' : '☐'}</ThemedText>
        <ThemedText type="small" style={{ flex: 1 }}>
          {role === 'owner'
            ? `I own or manage ${place.name} and have the right to share this photo. getmethere.travel may show it on this place's pages, credited as above.`
            : `I took this photo myself. getmethere.travel may show it on ${place.name}'s pages, credited as above.`}
        </ThemedText>
      </Pressable>
      <ErrorText message={error} />
      <Button label={busy ? 'Sending…' : 'Send photo'} onPress={send} disabled={busy || !url} />
    </EditSheet>
  );
}

const styles = StyleSheet.create({
  preview: { height: 180, borderRadius: 12, overflow: 'hidden' },
  check: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
