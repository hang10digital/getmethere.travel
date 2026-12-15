import { useLocalSearchParams } from 'expo-router';

import { AskAi, AskLocked } from '@/components/ask-ai';
import { Screen } from '@/components/ui';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';

/** Ask AI: a general travel chat (src/components/ask-ai.tsx, api/ask.ts). ?q= asks a question straight away, ?chat= opens one.
 * Signed out it shows a locked start page (AskLocked). */
export default function AskScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const { q, chat } = useLocalSearchParams<{ q?: string; chat?: string }>();
  usePageTitle('Ask AI');
  usePageMeta({ title: 'Ask AI about travel', description: 'Ask anything about travel. Answers use trips real travellers saved, places they love, and live flight and hotel prices.' });
  if (!authReady) return null;
  if (!user) {
    // Signed out: the page shows what it does, locked; any tap opens the sign-up sheet.
    return (
      <Screen>
        <AskLocked />
      </Screen>
    );
  }
  return (
    <Screen>
      <AskAi user={user} chat={/^[0-9a-f-]{36}$/i.test(chat ?? '') ? chat : undefined} q={typeof q === 'string' ? q.slice(0, 1000) : undefined} />
    </Screen>
  );
}
