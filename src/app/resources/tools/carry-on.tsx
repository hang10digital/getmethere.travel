import { View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { BudgetBagCheck } from '@/components/budget-bag-check';
import { CarryOnChecker } from '@/components/carry-on-checker';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

/**
 * Resources → Tools → Carry-on size checker: type your bag's size (inches or cm) and see which US airlines take it
 * as a carry-on or a free personal item. Limits: src/lib/carry-on.ts (the carry-on sizes comparison's figures).
 */
export default function CarryOnTool() {
  usePageMeta({ title: 'Carry-on size checker: will my bag fit?', description: 'Put in your bag’s size in inches or centimetres and see which airlines take it as a carry-on or a free personal item.' });
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Carry-on size checker"
        intro="Will your bag fit in the cabin? Check it against every big US airline, and Europe’s budget airlines."
        notes={
          <>
            <Callout kind="tip" title="Measure it packed" text="Measure from the bottom of the wheels to the top of the handle, with the bag full. Soft bags squeeze into the sizer at the gate; hard cases don’t." />
            <PointList icon="link" items={['[Carry-on sizes by airline](/how-to/carry-on-sizes)', '[Carry-on and liquids rules](/how-to/carry-on-rules)', '[Bag fee calculator](/resources/tools/bag-fees)', '[Packing light](/how-to/packing-light)', '[Budget airlines in Europe and Asia](/how-to/budget-airlines-europe-asia)']} />
          </>
        }>
        <View style={{ gap: Spacing.four }}>
          <CarryOnChecker />
          <BudgetBagCheck />
        </View>
      </ToolPage>
    </Screen>
  );
}
