import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LIMITS } from '@/lib/limits';
import { hasGoogle, newSessionToken, pickedPlace, suggestPlaces, type Suggestion } from '@/lib/google-places';

import { ThemedText } from './themed-text';
import { Field } from './ui';

/**
 * The Name box for a hotel or activity. With a Google key it suggests real places as you type; picking one
 * fills in the name and town and links the item to that place's page. Without a key it's a plain box.
 */
export function PlaceNameField({
  value,
  onChange,
  onPick,
  placeholder,
  label = 'Name',
}: {
  label?: string;
  value: string;
  /** Typed by hand: the item is no longer tied to a Google place. */
  onChange: (v: string) => void;
  onPick: (p: { name: string; googlePlaceId: string; town?: string; everyday?: boolean }) => void;
  placeholder: string;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hints, setHints] = useState<Suggestion[]>([]);
  const session = useRef<string | null>(null);

  const searching = hasGoogle && focused && value.trim().length >= 3;
  useEffect(() => {
    if (!searching) return;
    let live = true;
    const t = setTimeout(async () => {
      session.current ??= newSessionToken();
      const found = await suggestPlaces(value, session.current);
      if (live) setHints(found);
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [value, searching]);

  const pick = async (s: Suggestion) => {
    setHints([]);
    setFocused(false);
    const token = session.current ?? newSessionToken();
    session.current = null; // The pick ends this billing session.
    onPick({ name: s.name, googlePlaceId: s.placeId, everyday: s.everyday });
    const { town } = await pickedPlace(s.placeId, token);
    if (town) onPick({ name: s.name, googlePlaceId: s.placeId, town, everyday: s.everyday });
  };

  return (
    <View style={styles.wrap}>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        maxLength={LIMITS.itemTitle}
        onFocus={() => setFocused(true)}
        // Let a tap on a suggestion land before the list goes away.
        onBlur={() => setTimeout(() => setFocused(false), 200)}
      />
      {searching && hints.length > 0 && (
        <View style={[styles.list, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          {hints.map((h) => (
            <Pressable
              key={h.placeId}
              onPress={() => void pick(h)}
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small">{h.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                {h.detail}
              </ThemedText>
            </Pressable>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={styles.google}>
            Suggestions from Google
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 200, zIndex: 10 },
  list: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.one, zIndex: 20 },
  option: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 1 },
  google: { fontSize: 10, textAlign: 'right', paddingHorizontal: Spacing.three, paddingTop: 2 },
});
