import { Link } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Image } from '@/components/image';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { importIdeas, LinkImportError, linkIn, linkSite, pickScreenshots, type LinkImportResult, type Screenshot } from '@/lib/link-import';

/**
 * Paste a link (TikTok, Instagram, YouTube, a blog, a Google Maps list) or add screenshots, and the places
 * in it wait on the trip's Ideas for a planner to add (api/link-read.ts). Used in the trip's + Add sheet
 * ("From a link") and on /trips/import (from Ask AI or anywhere else, with a trip to pick).
 *
 * `tripFor` gives the trip to import into (it may create one first); null stops quietly.
 */
export function LinkImportForm({
  initialUrl = '',
  tripFor,
  onDone,
  onCancel,
  submitLabel = 'Find places',
}: {
  initialUrl?: string;
  tripFor: () => Promise<string | null>;
  onDone: (result: LinkImportResult, tripId: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 560;
  const [url, setUrl] = useState(initialUrl);
  const [shots, setShots] = useState<Screenshot[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askShot, setAskShot] = useState(false);
  const [noCredits, setNoCredits] = useState(false);
  const link = linkIn(url);

  const addShots = async () => {
    setError(null);
    try {
      const picked = await pickScreenshots();
      if (picked.length) setShots((s) => [...s, ...picked].slice(0, 4));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t open your photos.');
    }
  };

  const go = async () => {
    if (busy || (!link && !shots.length)) return;
    setBusy(true);
    setError(null);
    setNoCredits(false);
    try {
      const tripId = await tripFor();
      if (!tripId) return;
      const result = await importIdeas(tripId, { url: link ?? undefined, images: shots });
      onDone(result, tripId);
    } catch (e) {
      const err = e instanceof LinkImportError ? e : null;
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setAskShot(!!err?.needsScreenshot);
      setNoCredits(!!err?.noCredits);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="small" themeColor="textSecondary">
        {narrow
          ? 'Paste a TikTok, Instagram, YouTube, blog or Google Maps link and we’ll find the places in it. Uses a few Travel credits.'
          : 'Saw a great spot on TikTok, Instagram, YouTube, a blog or a friend’s Google Maps list? Paste the link and we’ll pull out the places it mentions for you to check and add to Ideas. Each read uses a few Travel credits.'}
      </ThemedText>
      <Field
        label="Link"
        value={url}
        onChangeText={(t) => {
          setUrl(t);
          setAskShot(false);
          setError(null);
        }}
        placeholder="https://www.tiktok.com/@… or a blog post"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        inputMode="url"
        maxLength={2000}
        onSubmitEditing={go}
        returnKeyType="go"
      />
      {link && url.trim() !== link ? (
        <ThemedText type="small" themeColor="textSecondary">
          Reading the {linkSite(link)} link in that text.
        </ThemedText>
      ) : null}

      {/* Phones, before any screenshot: one slim dashed button instead of a heading, a hint and a tall tile. */}
      {narrow && !shots.length && !askShot ? (
        <Pressable
          onPress={addShots}
          accessibilityRole="button"
          style={({ pressed }) => [styles.addRow, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            + Or add screenshots
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            up to 4
          </ThemedText>
        </Pressable>
      ) : (
      <View style={{ gap: Spacing.two }}>
        <View style={styles.shotHead}>
          <ThemedText type="smallBold">{askShot ? 'Add a screenshot instead' : 'Or add screenshots'}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            {askShot ? 'Show the caption and any tagged place.' : 'Up to 4. Handy for reels and stories.'}
          </ThemedText>
        </View>
        <View style={styles.shots}>
          {shots.map((s, n) => (
            <View key={s.uri + n} style={[styles.shot, { borderColor: theme.backgroundSelected }]}>
              <Image source={{ uri: s.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <Pressable
                onPress={() => setShots((all) => all.filter((_, k) => k !== n))}
                accessibilityRole="button"
                accessibilityLabel="Remove screenshot"
                hitSlop={6}
                style={styles.remove}>
                <ThemedText type="small" style={{ color: '#fff', fontWeight: '700' }}>
                  ✕
                </ThemedText>
              </Pressable>
            </View>
          ))}
          {shots.length < 4 ? (
            <Pressable
              onPress={addShots}
              accessibilityRole="button"
              style={({ pressed }) => [styles.shot, styles.addShot, { borderColor: askShot ? Accent : theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                + Add
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </View>
      )}

      <ErrorText message={error} />
      {noCredits ? (
        <Link href="/settings/account" style={{ color: Accent, fontWeight: '700' }}>
          Top up Travel credits →
        </Link>
      ) : null}
      <View style={styles.actions}>
        <Button label={busy ? 'Reading…' : submitLabel} disabled={busy || (!link && !shots.length)} onPress={go} />
        {onCancel ? <Button label="Cancel" variant="tertiary" onPress={onCancel} /> : null}
        {busy ? <ActivityIndicator size="small" color={Accent} /> : null}
      </View>
      {busy ? (
        <ThemedText type="small" themeColor="textSecondary">
          Reading {link ? `the ${linkSite(link)} ${shots.length ? 'link and your screenshots' : 'link'}` : 'your screenshots'}. This takes about 10 to 30 seconds.
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, paddingVertical: Spacing.two + 2 },
  shotHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' },
  shots: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  shot: { width: 72, height: 96, borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  addShot: { alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed' },
  remove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
});
