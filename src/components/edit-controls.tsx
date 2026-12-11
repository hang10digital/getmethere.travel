import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ItineraryItem } from '@/lib/types';

import { CompactRow } from './itinerary-views';
import { ThemedText } from './themed-text';

/** A small square icon button for edit mode. */
function IconButton({
  label,
  icon,
  onPress,
  disabled,
  danger,
}: {
  label: string;
  icon: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [
        styles.icon,
        { borderColor: danger ? '#D64545' : theme.backgroundSelected, backgroundColor: danger ? '#D64545' : pressed ? theme.backgroundElement : theme.background },
        disabled && { opacity: 0.3 },
      ]}>
      <ThemedText type="small" style={{ fontWeight: '700', color: danger ? '#ffffff' : theme.text }}>
        {icon}
      </ThemedText>
    </Pressable>
  );
}

/**
 * One plan in edit mode: the compact row, then move up / move down, edit and delete. Delete asks once
 * ("Delete?") before it removes anything. Moving past the top or bottom of a day goes to the day before or after.
 */
export function EditableRow({
  item,
  canUp,
  canDown,
  upLabel,
  downLabel,
  onMove,
  onEdit,
  onDelete,
  onOpen,
}: {
  item: ItineraryItem;
  canUp: boolean;
  canDown: boolean;
  upLabel: string;
  downLabel: string;
  onMove?: (dir: -1 | 1) => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpen: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  // Phones: the controls go under the plan, so its name keeps the full width.
  const narrow = useWindowDimensions().width < 640;
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);
  return (
    <View style={narrow ? styles.stack : styles.row}>
      <View style={narrow ? undefined : { flex: 1, minWidth: 0 }}>
        <CompactRow item={item} onPress={onOpen} />
      </View>
      <View style={[styles.controls, narrow && styles.controlsNarrow]}>
        {onMove ? (
          <>
            <IconButton icon="↑" label={upLabel} disabled={!canUp} onPress={() => onMove(-1)} />
            <IconButton icon="↓" label={downLabel} disabled={!canDown} onPress={() => onMove(1)} />
          </>
        ) : null}
        <IconButton icon="✎" label={`Edit ${item.title}`} onPress={onEdit} />
        {confirming ? (
          <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel={`Confirm delete ${item.title}`} style={styles.confirm}>
            <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '700' }}>
              Delete?
            </ThemedText>
          </Pressable>
        ) : (
          <IconButton icon="✕" label={`Delete ${item.title}`} onPress={() => setConfirming(true)} />
        )}
      </View>
    </View>
  );
}

/** "+ Add" for a day (or the ideas list), in edit mode. */
export function AddHere({ label = '+ Add', onPress }: { label?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={6} style={styles.add}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stack: { gap: 0 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  controlsNarrow: { justifyContent: 'flex-end', marginTop: -Spacing.one, marginBottom: Spacing.one },
  icon: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirm: { height: 32, borderRadius: 8, paddingHorizontal: Spacing.two, alignItems: 'center', justifyContent: 'center', backgroundColor: '#D64545' },
  add: { borderWidth: 1, borderStyle: 'dashed', borderColor: Accent, borderRadius: 8, paddingHorizontal: Spacing.two + 2, paddingVertical: Spacing.one },
});
