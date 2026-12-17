import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/components/main-nav';
import { SheetGrab, useSwipeDown } from '@/components/swipe-sheet';
import { useTheme } from '@/hooks/use-theme';

/**
 * A phone bottom sheet that flies up over the page (pass it as Screen's `overlay`): swipe down, tap outside or
 * the content's own Done to close. Used for Trip details and Route details on phones, so opening them is obvious.
 */
export function FlyUpSheet({ onClose, label, children }: { onClose: () => void; label: string; children: React.ReactNode }) {
  const theme = useTheme();
  const swipe = useSwipeDown(onClose);
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <View style={styles.cover}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={`Close ${label}`} />
      <View ref={swipe} style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: tabSpace ? 0 : insets.bottom }]} accessibilityViewIsModal accessibilityLabel={label}>
        <SheetGrab onClose={onClose} />
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: -4 }, elevation: 10 },
  body: { paddingBottom: 24 },
});
