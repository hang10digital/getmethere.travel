import { View } from 'react-native';

import { ThemedText } from './themed-text';
import { Chip, Row } from './ui';

/** A single-choice picker. Phones show the options as chips; the web version is a dropdown. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  width?: number;
}) {
  return (
    <View style={{ gap: 4 }}>
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
      <Row>
        {options.map((o) => (
          <Chip key={o.value || '_'} label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
        ))}
      </Row>
    </View>
  );
}
