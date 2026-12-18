import { Linking, Pressable } from 'react-native';

import { Callout, InfoTable, Steps } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

const CHECKED = 'December 2026';
const SOURCE = 'https://travel.state.gov/en/passports/apply/help/processing-time.html';

/** Resources → Tools → US passport wait times: State Department processing times, and what to do when you’re short of time. */
export default function PassportWaitTool() {
  usePageMeta({ title: 'US passport processing times', description: 'How long a US passport takes right now, routine vs expedited, plus mailing time and what to do if you travel within 14 days.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="US passport wait times"
        intro="How long a new passport or renewal takes right now."
        notes={
          <>
            <Callout kind="tip" title="Check the expiry date now" text="Many countries want 6 months left on your passport when you arrive. Add your passport to Travel documents and we’ll warn you on trips." />
            <Pressable onPress={() => Linking.openURL(SOURCE)} accessibilityRole="link">
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                Current times on travel.state.gov →
              </ThemedText>
            </Pressable>
          </>
        }>
        <Row style={{ gap: Spacing.four }}>
          <Stat big="4–6 weeks" label="Routine processing" />
          <Stat big="2–3 weeks" label="Expedited (+$60)" />
          <Stat big="Up to 2 weeks" label="Mailing, each way" />
        </Row>
        <InfoTable
          head={['If you…', 'Do this']}
          rows={[
            ['Renew an adult passport, no rush', '**Renew online** on travel.state.gov (if eligible)'],
            ['Fly in more than ~10 weeks', 'Routine service is fine'],
            ['Fly in 4–10 weeks', 'Pay for **expedited**, and 1–3 day return delivery'],
            ['Fly within 14 days', 'Book an **urgent appointment** at a passport agency, with proof of travel'],
          ]}
          note={`State Department figures, checked ${CHECKED}. Processing time starts when they receive your application, not when you mail it.`}
        />
        <Steps
          items={[
            { title: 'Find your old passport', text: 'Renewing by mail or online needs it (if it’s undamaged and issued in the last 15 years when you were 16 or older).' },
            { title: 'Get a proper photo', text: 'Photos are the most common reason applications are held up.' },
            { title: 'Track it', text: 'Check status online about a week after you send it.' },
          ]}
        />
      </ToolPage>
    </Screen>
  );
}
