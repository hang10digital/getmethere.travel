import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LIMITS, nearLimit } from '@/lib/limits';
import { formatTime } from '@/lib/prefs';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { CharCount } from './ui';

/** Pieces shared by the full conversation page and the 💬 dropdown. */

export const clock = (iso: string) => {
  const d = new Date(iso);
  return formatTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
};
/** "Today", "Yesterday" or "Fri, Dec 11", for the line between days (as in trip chat). */
export function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return 'Today';
  if (d.toDateString() === new Date(Date.now() - 86400000).toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}

/** Text with web links you can tap. */
export function Linked({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <ThemedText selectable style={{ color, fontSize: 15, lineHeight: 21 }}>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <ThemedText key={i} onPress={() => void Linking.openURL(p)} style={{ color, textDecorationLine: 'underline', fontSize: 15, lineHeight: 21 }}>
            {p}
          </ThemedText>
        ) : (
          p
        ),
      )}
    </ThemedText>
  );
}

/** The box at the bottom: grows to a few lines, Enter sends on the web (Shift+Enter for a new line). */
export function Composer({ placeholder, onSend, autoFocus }: { placeholder: string; onSend: (text: string) => Promise<boolean>; autoFocus?: boolean }) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [height, setHeight] = useState(40);
  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    const ok = await onSend(text);
    setSending(false);
    if (ok) {
      setDraft('');
      setHeight(40);
    }
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={[styles.composer, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          multiline
          autoFocus={autoFocus}
          maxLength={LIMITS.chat}
          onContentSizeChange={(e) => setHeight(Math.min(140, Math.max(40, e.nativeEvent.contentSize.height)))}
          onKeyPress={(e) => {
            const ev = e.nativeEvent as { key?: string; shiftKey?: boolean };
            if (Platform.OS === 'web' && ev.key === 'Enter' && !ev.shiftKey) {
              (e as unknown as { preventDefault?: () => void }).preventDefault?.();
              void send();
            }
          }}
          style={[styles.input, { color: theme.text, height }]}
          accessibilityLabel="Message"
        />
        <Pressable
          onPress={() => void send()}
          disabled={!draft.trim() || sending}
          accessibilityRole="button"
          accessibilityLabel="Send"
          style={[styles.send, { backgroundColor: Accent, opacity: !draft.trim() || sending ? 0.4 : 1 }]}>
          <LineIcon name="up" color="#ffffff" size={18} />
        </Pressable>
      </View>
      {nearLimit(draft.length, LIMITS.chat) ? (
        <View style={{ alignSelf: 'flex-end' }}>
          <CharCount value={draft} max={LIMITS.chat} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, borderWidth: 1, borderRadius: 22, paddingLeft: Spacing.three, paddingRight: 5, paddingVertical: 5 },
  input: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 9, outlineStyle: 'none' } as object,
  send: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
});
