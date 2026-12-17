import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';

import { SheetGrab, useSwipeDown } from './swipe-sheet';

// Its own small file (was in itinerary-views.tsx), so sheets used on every page, like the sign-up sheet,
// don't pull the whole itinerary code into the first download.

/** A pop-up holding one item's full card, for views that only show a summary. */
/**
 * `panel`: the sheet is itself the rounded card (width and colour given), so its scroll and scrollbar
 * stay inside the card's edge. Without it, children bring their own card.
 */
export function ItemSheet({
  children,
  onClose,
  panel,
  overlay,
}: {
  children: React.ReactNode;
  onClose: () => void;
  panel?: { maxWidth: number; backgroundColor: string };
  /** Floats above the sheet, e.g. an Undo toast (the page's own would sit under the pop-up). */
  overlay?: React.ReactNode;
}) {
  // Phones: a full-width sheet from the bottom with little padding, so the plan gets the whole width.
  const phone = useWindowDimensions().width < 560;
  const edge = usePopupEdge();
  // Phones: swipe down closes it (the grab bar sits on the card, or above the plan card over the backdrop).
  const swipe = useSwipeDown(onClose, phone);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheetWrap, phone && styles.sheetWrapPhone]} pointerEvents="box-none">
        <ScrollView
          ref={swipe}
          style={[styles.sheet, panel && { ...panel, borderRadius: 18 }, phone && styles.sheetPhone, phone && panel && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, panel && edge]}
          contentContainerStyle={{ padding: phone ? Spacing.two : Spacing.three, paddingBottom: phone ? Spacing.four : Spacing.three, paddingTop: phone ? 0 : Spacing.three }}>
          {phone ? <SheetGrab onClose={onClose} light={!panel} /> : null}
          {children}
        </ScrollView>
      </View>
      {overlay}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 160, maxHeight: '90%', flexGrow: 0 },
  sheetWrapPhone: { justifyContent: 'flex-end', padding: 0 },
  sheetPhone: { maxHeight: '92%' },
});
