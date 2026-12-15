import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { SharedAnswerView } from '@/components/ask-ai';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadSharedAnswer, type SharedAnswer } from '@/lib/ai-ask';
import { openAskBubble } from '@/lib/ask-bubble';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { selectCurrentUser, useStore } from '@/lib/store';

/**
 * A shared Ask AI answer (/answers/<id>): read-only, open to anyone with the link, signed in or not. It shows
 * the saved answer and never calls the AI, so nobody's credits are used. "Ask your own" opens Ask AI.
 */
export default function SharedAnswerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useStore(selectCurrentUser);
  const [shared, setShared] = useState<SharedAnswer | null | undefined>(undefined);
  useLoad(() => loadSharedAnswer(String(id ?? '')).then(setShared), `answer:${id}`);
  usePageTitle(shared ? shared.question.slice(0, 60) : 'Shared answer');
  usePageMeta({ title: shared ? `“${shared.question.slice(0, 80)}” · Ask AI` : 'A travel answer from Ask AI', description: shared ? shared.reply.slice(0, 160) : 'An answer someone shared from Ask AI on getmethere.travel.' });

  return (
    <Screen>
      <View style={{ gap: Spacing.four, paddingBottom: Spacing.five }}>
        <View style={{ gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary" style={{ letterSpacing: 0.4, textTransform: 'uppercase', fontWeight: '700' }}>
            ✨ Shared from Ask AI
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Someone shared this answer with you. AI can be wrong, so check details before you book.
          </ThemedText>
        </View>
        {shared === undefined ? <ActivityIndicator color={Accent} /> : null}
        {shared === null ? (
          <ThemedText>This link doesn’t work any more. The person who shared it may have removed it.</ThemedText>
        ) : null}
        {shared ? <SharedAnswerView shared={shared} /> : null}
        {shared !== undefined ? (
          <View style={{ alignItems: 'flex-start', gap: Spacing.two }}>
            <Button label="✨ Ask your own question" onPress={() => (user ? openAskBubble() : router.push('/ask'))} />
            <ThemedText type="small" themeColor="textSecondary">
              Ask anything about travel: where to go, where to stay, how to get around.
            </ThemedText>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
