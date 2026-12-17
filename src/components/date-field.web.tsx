import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/** Date (YYYY-MM-DD) or time (HH:MM) input using the browser's own pickers. */
export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  mode?: 'date' | 'time';
  /** Earliest date (YYYY-MM-DD) or time (HH:MM) allowed. The date picker greys out earlier days and opens on this month. */
  min?: string;
  /** Latest date (YYYY-MM-DD) or time (HH:MM) allowed. */
  max?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <input
        type={mode}
        min={min || undefined}
        max={max || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        style={{
          border: `1px solid ${theme.backgroundSelected}`,
          borderRadius: Spacing.two,
          padding: `0 ${Spacing.three}px`,
          // Date and time inputs have different natural sizes; pin both so a row lines up.
          height: 42,
          // iOS Safari gives a date input a wide natural size; this keeps it inside the box and to the same
          // slim look as the text fields.
          WebkitAppearance: 'none',
          appearance: 'none',
          textAlign: 'left',
          width: '100%',
          minWidth: 0,
          maxWidth: '100%',
          display: 'block',
          boxSizing: 'border-box',
          fontSize: 16,
          fontFamily: 'inherit',
          color: theme.text,
          backgroundColor: theme.background,
          colorScheme: theme.background === '#000000' ? 'dark' : 'light',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.one, flexGrow: 1, flexBasis: 0, minWidth: 0, maxWidth: '100%', overflow: 'hidden' },
});
