import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadPlacePhotoSubmissions, reviewPlacePhoto, type PlacePhotoSubmission } from '@/lib/api';

import { placeHref } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText, Row } from './ui';

/**
 * Photos travellers and owners sent for place pages. Approve makes one the place's photo for everyone
 * (credited as they asked); Reject drops it. Nothing shows on the site until approved.
 */
export function PhotoSubmissionsTool() {
  const theme = useTheme();
  const [list, setList] = useState<PlacePhotoSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const { loading } = useLoad(async () => setList(await loadPlacePhotoSubmissions()), 'photo-submissions');

  const decide = async (s: PlacePhotoSubmission, approve: boolean) => {
    setBusy(s.id);
    setError(null);
    try {
      await reviewPlacePhoto(s, approve);
      setList((l) => l.filter((x) => x.id !== s.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold">Photos people sent</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {loading && !list.length
          ? 'Loading…'
          : list.length
            ? `${list.length} waiting. Approving one makes it the place's photo for everyone, with their credit.`
            : 'Nothing waiting. Travellers and owners can send photos from any place page.'}
      </ThemedText>
      <ErrorText message={error} />
      <View style={styles.grid}>
        {list.map((s) => {
          const [cityKey, ...rest] = s.placeKey.split('/');
          return (
            <View key={s.id} style={[styles.item, { borderColor: theme.backgroundSelected }]}>
              <Image source={{ uri: s.photoUrl }} style={styles.photo} contentFit="cover" />
              <Link href={placeHref({ cityKey, key: rest.join('/') })}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {s.placeName}
                </ThemedText>
              </Link>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={{ fontSize: 12 }}>
                {[s.location, s.role === 'owner' ? 'From the owner' : 'From a traveller', s.credit ? `Credit: ${s.credit}` : null].filter(Boolean).join(' · ')}
              </ThemedText>
              <Row>
                <Button label="Approve" onPress={() => decide(s, true)} disabled={busy === s.id} />
                <Button label="Reject" variant="secondary" onPress={() => decide(s, false)} disabled={busy === s.id} />
              </Row>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  item: { width: 260, gap: 6, borderWidth: 1, borderRadius: 14, padding: Spacing.two },
  photo: { width: '100%', height: 150, borderRadius: 10 },
});
