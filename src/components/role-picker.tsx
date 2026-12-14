import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { ROLE_CHOICES } from '@/lib/group';
import type { TripRole } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Chip, Row } from './ui';

/**
 * Planner / Contributor / Viewer, with one line on what the picked role can do. Used when adding people
 * to a trip, changing someone's role, and choosing what the invite link makes people.
 */
export function RolePicker({ value, onChange, note }: { value: TripRole; onChange: (role: TripRole) => void; note?: string }) {
  const hint = ROLE_CHOICES.find((r) => r.value === value)?.hint;
  return (
    <View style={{ gap: Spacing.one }}>
      <Row>
        {ROLE_CHOICES.map((r) => (
          <Chip key={r.value} label={r.label} selected={value === r.value} onPress={() => onChange(r.value)} />
        ))}
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        {[hint, note].filter(Boolean).join(' ')}
      </ThemedText>
    </View>
  );
}
