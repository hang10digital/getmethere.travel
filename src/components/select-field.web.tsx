import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/** A single-choice dropdown (the browser's own select on the web). */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  width = 200,
}: {
  label?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  width?: number;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        style={{
          border: `1px solid ${theme.backgroundSelected}`,
          borderRadius: 10,
          padding: `0 ${Spacing.three}px`,
          height: 42,
          width,
          fontSize: 15,
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          color: theme.text,
          backgroundColor: theme.background,
          colorScheme: theme.background === '#000000' ? 'dark' : 'light',
        }}>
        {options.map((o) => (
          <option key={o.value || '_'} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.one },
});
