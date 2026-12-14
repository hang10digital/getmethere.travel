import { View } from 'react-native';

import { Field } from './ui';

/** Date (YYYY-MM-DD) or time (HH:MM) input. The web version uses the browser's own pickers. */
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
  /** Earliest date allowed (YYYY-MM-DD). Only the web picker uses it. */
  min?: string;
  /** Latest date allowed (YYYY-MM-DD). Only the web picker uses it. */
  max?: string;
}) {
  return (
    // Equal shares of the row, so a date and a time line up with the row below.
    <View style={{ flexGrow: 1, flexBasis: 0, minWidth: 160 }}>
    <Field
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder={mode === 'date' ? 'YYYY-MM-DD' : 'HH:MM'}
      keyboardType="numbers-and-punctuation"
    />
    </View>
  );
}
