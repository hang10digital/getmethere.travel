import { View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { EsimCheck } from '@/components/esim-check';
import { EsimSellerList } from '@/components/partner-links';
import { GearPicks } from '@/components/gear-picks';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { RoamingCheck } from '@/components/roaming-check';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Resources → Tools → Phone abroad: what your US carrier's roaming costs for your trip next to a travel eSIM.
 * Prices: src/lib/phone-roaming.ts and src/lib/esim-prices.ts (the same figures as the two articles).
 */
export default function PhoneAbroadTool() {
  usePageMeta({ title: 'Phone abroad cost: roaming vs travel eSIM', description: 'Pick your carrier and trip length to see what international roaming costs, then compare it with a travel eSIM for the same trip.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Phone abroad: roaming vs eSIM"
        intro="What your US carrier charges for your trip, next to what a travel eSIM costs."
        notes={
          <>
            <Callout kind="tip" title="Check your phone first" text="A travel eSIM needs an unlocked phone that takes eSIMs. Your own line can stay on for texts and codes: just switch off data roaming on it." />
            <GearPicks pageKey="/resources/tools/phone-abroad" />
            <PointList icon="link" items={['[Phone plans abroad, carrier by carrier](/how-to/phone-plans-abroad)', '[Travel eSIMs compared](/how-to/esim-providers)', '[Plug adapters and power banks](/how-to/adapters-and-power-banks)']} />
          </>
        }>
        <View style={{ gap: Spacing.four }}>
          <RoamingCheck />
          <EsimCheck />
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">Where to buy one</ThemedText>
            <EsimSellerList source="esim" />
          </View>
        </View>
      </ToolPage>
    </Screen>
  );
}
