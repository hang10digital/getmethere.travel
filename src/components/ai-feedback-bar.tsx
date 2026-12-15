import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * 👍 / 👎 under an AI answer, and Try again. A 👎 asks (optionally) what went wrong. Ratings are saved by the
 * caller (rateAi) with a copy of the answer, for Admin → AI.
 */
export function AiFeedbackBar({
  onRate,
  onRetry,
  retrying,
  extra,
}: {
  onRate: (rating: 1 | -1, reason?: string) => void;
  onRetry?: () => void;
  retrying?: boolean;
  /** More actions on the same row (Ask AI's Share). */
  extra?: React.ReactNode;
}) {
  const theme = useTheme();
  const [rated, setRated] = useState<1 | -1 | null>(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [thanked, setThanked] = useState(false);

  const rate = (r: 1 | -1) => {
    setRated(r);
    setThanked(false);
    setAsking(r === -1);
    onRate(r);
  };
  const send = () => {
    onRate(-1, reason.trim() || undefined);
    setAsking(false);
    setThanked(true);
  };

  return (
    <View style={{ gap: Spacing.one }}>
      <View style={styles.row}>
        <Pressable onPress={() => rate(1)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Good answer" accessibilityState={{ selected: rated === 1 }}>
          <ThemedText type="small" style={[styles.thumb, rated === 1 && { opacity: 1 }]}>
            👍
          </ThemedText>
        </Pressable>
        <Pressable onPress={() => rate(-1)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Bad answer" accessibilityState={{ selected: rated === -1 }}>
          <ThemedText type="small" style={[styles.thumb, rated === -1 && { opacity: 1 }]}>
            👎
          </ThemedText>
        </Pressable>
        {onRetry ? (
          <Pressable onPress={onRetry} disabled={retrying} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600', opacity: retrying ? 0.5 : 1 }}>
              ↻ {retrying ? 'Trying again...' : 'Try again'}
            </ThemedText>
          </Pressable>
        ) : null}
        {extra}
        {rated === 1 || thanked ? (
          <ThemedText type="small" themeColor="textSecondary">
            Thanks for the feedback
          </ThemedText>
        ) : null}
      </View>
      {asking ? (
        <View style={styles.row}>
          <TextInput
            value={reason}
            onChangeText={(t) => setReason(t.slice(0, 500))}
            placeholder="What was wrong? (optional)"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="What was wrong with the answer"
            onSubmitEditing={send}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          />
          <Pressable onPress={send} hitSlop={6} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Send
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  thumb: { fontSize: 16, opacity: 0.55 },
  input: { flexGrow: 1, flexBasis: 200, borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: 6, fontSize: 14 },
});
