import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewProps, type ScrollViewInstance } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useDragScroll } from '@/hooks/use-drag-scroll';
import { useTheme } from '@/hooks/use-theme';

/**
 * A drop-in sideways ScrollView that shows ‹ › buttons on its edges when there is more to scroll, and
 * hides each one at its end. Touch and trackpad scrolling still work as before. `style` goes on the
 * wrapper so layout stays the same as a bare ScrollView.
 */
export const HScroll = forwardRef<ScrollViewInstance, ScrollViewProps>(function HScroll(
  { style, onScroll, onLayout, onContentSizeChange, children, ...rest },
  ref,
) {
  const theme = useTheme();
  const inner = useRef<ScrollViewInstance>(null);
  useImperativeHandle(ref, () => inner.current as ScrollViewInstance);
  useDragScroll(inner);
  const [width, setWidth] = useState(0);
  const [content, setContent] = useState(0);
  const [x, setX] = useState(0);
  const overflows = content > width + 4 && width > 0;
  const canBack = overflows && x > 4;
  const canNext = overflows && x + width < content - 4;
  const page = useCallback(
    (dir: 1 | -1) => inner.current?.scrollTo({ x: Math.max(0, x + dir * width * 0.8), animated: true }),
    [x, width],
  );
  const arrow = (dir: 1 | -1) => (
    <Pressable
      onPress={() => page(dir)}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Scroll left' : 'Scroll right'}
      style={[
        styles.arrow,
        dir < 0 ? { left: 2 } : { right: 2 },
        { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
      ]}>
      <ThemedText style={{ fontSize: 18, lineHeight: 20 }}>{dir < 0 ? '‹' : '›'}</ThemedText>
    </Pressable>
  );
  return (
    <View style={style}>
      <ScrollView
        {...rest}
        ref={inner}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          onLayout?.(e);
        }}
        onContentSizeChange={(w, h) => {
          setContent(w);
          onContentSizeChange?.(w, h);
        }}
        onScroll={(e) => {
          setX(e.nativeEvent.contentOffset.x);
          onScroll?.(e);
        }}>
        {children}
      </ScrollView>
      {canBack ? arrow(-1) : null}
      {canNext ? arrow(1) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -15,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
});
