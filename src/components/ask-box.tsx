import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { micWide, useMic } from '@/components/mic-button';
import { CharCount, ErrorText } from '@/components/ui';
import { useGrowingInput } from '@/hooks/use-growing-input';
import { useTheme } from '@/hooks/use-theme';
import { ASK_MESSAGE_MAX } from '@/lib/ask-href';
import { askInBubble, cityIdeas, generalIdeas, useIdeas } from '@/lib/ask-bubble';
import { askToJoin } from '@/lib/join-prompt';
import { nearLimit } from '@/lib/limits';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/**
 * A one-line "Ask AI" box for other pages (Home, city pages): typing a question and pressing Ask opens
 * the Ask AI panel (side panel, or the bottom sheet on phones) and asks it there. Ideas only fill the box. `place` makes it about one city ("Ask about San Diego"), with ideas to tap.
 * Signed out it shows locked (greyed, "Sign up free to ask"): any tap opens the sign-up sheet, and the idea they
 * tapped is asked once they're in.
 */
export function AskBox({ place }: { place?: string }) {
  const theme = useTheme();
  // A phone-width box fits one short line; the long hint would wrap and be cut in half.
  const phone = useWindowDimensions().width < 500;
  const [text, setText] = useState('');
  const me = useStore(selectCurrentUser);
  // Three ideas from a bigger pool, a new pick each visit (about the city on a city page).
  const ideas = useIdeas(place ? cityIdeas(place) : generalIdeas(me?.homeCity), 3);
  const signedIn = me != null;
  const locked = useStore(selectAuthReady) && !signedIn;
  // One line that grows with a long question (about seven lines), then scrolls.
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const box = useGrowingInput(input, 38, 170, text);
  const write = (t: string) => {
    setText(t);
    box.grow();
  };
  const { mic, listening, wide, error: micError, stop: stopMic } = useMic(text, write, { size: 36 });
  const go = (q: string) => {
    const m = q.trim();
    if (locked) return askToJoin({ reason: 'ask', resume: () => askInBubble(m), persist: { kind: 'ask', q: m } });
    if (!m) return;
    stopMic();
    askInBubble(m);
    setText('');
    box.reset();
  };
  // An idea goes into the box to change or send.
  const fill = (idea: string) => {
    write(idea);
    setTimeout(() => input.current?.focus(), 0);
  };
  if (locked) return <LockedAskBox place={place} ideas={ideas} onTap={go} />;
  return (
    // Phones: the box runs edge to edge so the question gets the most room.
    <View style={[styles.box, phone && styles.boxPhone, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.head}>
        <ThemedText style={{ fontSize: 18 }}>💬</ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {place ? `Ask AI about ${place}` : 'Ask AI anything about travel'}
        </ThemedText>
      </View>
      <View style={[styles.field, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }, (box.height > 38 || wide) && styles.fieldTall, wide && micWide.box]}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={write}
          multiline
          onContentSizeChange={box.onContentSizeChange}
          onKeyPress={(e) => {
            const ev = e.nativeEvent as { key: string; shiftKey?: boolean };
            if (ev.key === 'Enter' && !ev.shiftKey) {
              (e as unknown as { preventDefault?: () => void }).preventDefault?.();
              go(text);
            }
          }}
          maxLength={ASK_MESSAGE_MAX}
          placeholder={listening ? 'Listening… say your question' : phone ? (place ? `Ask about ${place}…` : 'Where to go, what to see…') : place ? `Where to eat, stay, how to get around ${place}…` : 'Where to go, how to get there, what people love…'}
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text, height: box.height }, wide && micWide.input]}
          accessibilityLabel={place ? `Ask AI about ${place}` : 'Ask AI a travel question'}
        />
        {mic}
        <Pressable onPress={() => go(text)} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Ask" style={[styles.send, { opacity: text.trim() ? 1 : 0.45 }]}>
          <LineIcon name="arrowUp" color="#ffffff" size={18} />
        </Pressable>
      </View>
      <ErrorText message={micError} />
      {nearLimit(text.length, ASK_MESSAGE_MAX) ? (
        <View style={{ alignSelf: 'flex-end', marginTop: -4 }}>
          <CharCount value={text} max={ASK_MESSAGE_MAX} />
        </View>
      ) : null}
      {/* Phones: the example questions sit on one line you can swipe. */}
      {(() => {
        const chips = ideas.map((i) => (
          <Pressable key={i} onPress={() => fill(i)} accessibilityRole="button" style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.idea, { borderColor: hovered ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
            <ThemedText type="small" numberOfLines={1}>
              {i}
            </ThemedText>
          </Pressable>
        ));
        return phone ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.ideasScroll} contentContainerStyle={styles.ideasRow}>
            {chips}
          </ScrollView>
        ) : (
          <View style={styles.ideas}>{chips}</View>
        );
      })()}
    </View>
  );
}

/** The signed-out box: looks like the real one, greyed, with a lock; every tap asks them to join. */
function LockedAskBox({ place, ideas, onTap }: { place?: string; ideas: string[]; onTap: (q: string) => void }) {
  const theme = useTheme();
  // Phones: edge to edge like the real box, so the page padding isn't doubled.
  const phone = useWindowDimensions().width < 500;
  return (
    <View style={[styles.box, phone && styles.boxPhone, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.head}>
        <ThemedText style={{ fontSize: 18 }}>💬</ThemedText>
        <ThemedText type="smallBold" style={{ fontSize: 16, flexShrink: 1 }}>
          {place ? `Ask AI about ${place}` : 'Ask AI anything about travel'}
        </ThemedText>
        <View style={[styles.lockTag, { borderColor: theme.backgroundSelected }]}>
          <LineIcon name="lock" color={theme.textSecondary} size={12} />
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, fontWeight: '600' }}>
            Free account
          </ThemedText>
        </View>
      </View>
      <Pressable
        onPress={() => onTap('')}
        accessibilityRole="button"
        accessibilityLabel="Sign up free to ask AI"
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.field, { backgroundColor: theme.background, borderColor: hovered ? Accent : theme.backgroundSelected }]}>
        <LineIcon name="lock" color={theme.textSecondary} size={16} />
        <ThemedText numberOfLines={1} themeColor="textSecondary" style={[styles.input, { opacity: 0.75 }]}>
          {place ? `Where to eat, stay, how to get around ${place}…` : 'Where to go, how to get there, what people love…'}
        </ThemedText>
        <View style={styles.joinBtn}>
          <ThemedText style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>Sign up free to ask</ThemedText>
        </View>
      </Pressable>
      <View style={[styles.ideas, { opacity: 0.6 }]}>
        {ideas.map((i) => (
          <Pressable key={i} onPress={() => onTap(i)} accessibilityRole="button" style={[styles.idea, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            <ThemedText type="small" numberOfLines={1}>
              {i}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lockTag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 'auto' },
  joinBtn: { height: 38, borderRadius: 19, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  box: { borderRadius: 18, padding: Spacing.three, gap: Spacing.two },
  boxPhone: { marginHorizontal: -Spacing.four, borderRadius: 0, paddingHorizontal: Spacing.three },
  ideasScroll: { marginHorizontal: -Spacing.three, flexGrow: 0 },
  ideasRow: { gap: Spacing.two, paddingHorizontal: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  field: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, padding: 5, paddingLeft: Spacing.three },
  fieldTall: { borderRadius: 22, alignItems: 'flex-end' },
  input: { flex: 1, fontSize: 16, lineHeight: 22, paddingVertical: 8, minHeight: 38, maxHeight: 170, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  idea: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' },
});
