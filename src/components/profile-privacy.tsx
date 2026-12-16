import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { VISIBILITY_CHOICES } from '@/lib/profile';
import type { ProfileVisibility } from '@/lib/types';

import { ThemedText } from './themed-text';

/** Who can see your profile (Public / Travellers only / Travel friends) and whether upcoming trips show. Saved with the profile. */
export function ProfilePrivacyFields({
  visibility,
  onVisibility,
  showUpcoming,
  onShowUpcoming,
  showRank,
  onShowRank,
  rankLabel,
}: {
  visibility: ProfileVisibility;
  onVisibility: (v: ProfileVisibility) => void;
  showUpcoming: boolean;
  onShowUpcoming: (v: boolean) => void;
  /** The opt-in rank badge; leave out to hide the switch. */
  showRank?: boolean;
  onShowRank?: (v: boolean) => void;
  /** e.g. "Nomad · Level 37", to say what would show. */
  rankLabel?: string;
}) {
  const theme = useTheme();
  return (
    <>
      <View style={{ gap: Spacing.two }} accessibilityRole="radiogroup">
        {VISIBILITY_CHOICES.map((c) => {
          const on = visibility === c.value;
          return (
            <Pressable
              key={c.value}
              onPress={() => onVisibility(c.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.choice, { borderColor: on ? Accent : theme.backgroundSelected, backgroundColor: on ? AccentTint : 'transparent' }]}>
              <View style={[styles.radio, { borderColor: on ? Accent : theme.textSecondary }]}>{on ? <View style={styles.radioDot} /> : null}</View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold" style={on ? { color: '#0b3d36' } : undefined}>
                  {c.label}
                </ThemedText>
                <ThemedText type="small" style={{ color: on ? '#2d5a54' : theme.textSecondary }}>
                  {c.hint}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
        <ThemedText type="small" themeColor="textSecondary">
          Each trip and list keeps its own setting: private trips never show on your profile, and public trips still show on Discover.
        </ThemedText>
      </View>
      <View style={styles.toggleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Show upcoming trips</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Trips that haven&apos;t happened yet say when you&apos;ll be away. Turn this off to show only trips you&apos;ve done.
          </ThemedText>
        </View>
        <Switch value={showUpcoming} onValueChange={onShowUpcoming} trackColor={{ true: Accent, false: theme.backgroundSelected }} />
      </View>
      {onShowRank ? (
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText type="smallBold">Show my rank</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              A small rank badge on your picture and under your name{rankLabel ? ` (${rankLabel})` : ''}, for showing off. Off unless you turn it on.
            </ThemedText>
          </View>
          <Switch value={!!showRank} onValueChange={onShowRank} trackColor={{ true: Accent, false: theme.backgroundSelected }} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', borderWidth: 1, borderRadius: 12, padding: Spacing.three },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
