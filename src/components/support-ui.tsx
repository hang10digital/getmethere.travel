import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ago } from '@/lib/admin';
import { LIMITS } from '@/lib/limits';
import type { SupportMessage, SupportStatus } from '@/lib/support';

import { Tag } from './admin-ui';
import { ThemedText } from './themed-text';
import { Button, CharCount, ErrorText, Row } from './ui';

/** Open / Answered / Closed, worded for whoever is looking. */
export function StatusTag({ status, admin }: { status: SupportStatus; admin?: boolean }) {
  if (status === 'open') return <Tag label={admin ? 'Needs reply' : 'Open'} tone={admin ? 'accent' : undefined} />;
  if (status === 'answered') return <Tag label={admin ? 'Answered' : 'Replied'} tone={admin ? undefined : 'accent'} />;
  return <Tag label="Closed" />;
}

/** A small accent dot for something new. */
export function UnreadDot() {
  return <View style={styles.dot} accessibilityLabel="New reply" />;
}

/** A multi-line text box with the usual label and near-the-limit counter. */
export function TextArea({ label, minHeight = 140, ...props }: TextInputProps & { label?: string; minHeight?: number }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.one }}>
      <View style={styles.head}>
        {label ? <ThemedText type="smallBold">{label}</ThemedText> : <View />}
        <CharCount value={props.value} max={props.maxLength} />
      </View>
      <TextInput
        multiline
        textAlignVertical="top"
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={[styles.area, { minHeight, color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
    </View>
  );
}

/**
 * The conversation: each message under who wrote it. Support replies sit on a soft tint so the
 * two sides are easy to tell apart without chat bubbles.
 */
export function SupportThread({ messages, requester, viewer }: { messages: SupportMessage[]; requester: string; viewer: 'user' | 'admin' }) {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.three }}>
      {messages.map((m) => {
        const who = m.from_admin ? (viewer === 'admin' ? 'You (support)' : 'getmethere.travel support') : viewer === 'user' ? 'You' : requester;
        return (
          <View
            key={m.id}
            style={[styles.message, m.from_admin ? { backgroundColor: theme.backgroundElement } : { borderColor: theme.backgroundSelected, borderWidth: 1 }]}>
            <View style={styles.head}>
              <ThemedText type="smallBold" style={m.from_admin ? { color: Accent } : undefined}>
                {who}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {ago(m.created_at)}
              </ThemedText>
            </View>
            <ThemedText style={styles.body}>{m.body}</ThemedText>
          </View>
        );
      })}
    </View>
  );
}

/** Reply box with a Send button; clears itself once sent. */
export function ReplyBox({
  onSend,
  placeholder,
  label = 'Send reply',
  extra,
}: {
  onSend: (body: string) => Promise<void>;
  placeholder: string;
  label?: string;
  extra?: React.ReactNode;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: Spacing.two }}>
      <TextArea value={draft} onChangeText={setDraft} placeholder={placeholder} maxLength={LIMITS.supportMessage} minHeight={110} accessibilityLabel="Reply" />
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', gap: Spacing.three }}>
        <Button
          label={busy ? 'Sending…' : label}
          disabled={busy || !draft.trim()}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await onSend(draft);
              setDraft('');
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
        {extra}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two },
  area: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16, lineHeight: 22 },
  message: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.one },
  body: { lineHeight: 24 },
});
