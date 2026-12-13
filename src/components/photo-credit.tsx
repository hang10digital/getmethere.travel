import { Linking, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';

/**
 * A photographer's credit in small text at the bottom right of a hero photo, so it takes no line of its
 * own under the photo. Put it inside the photo's (relatively placed) view. Tapping it opens the source.
 */
export function PhotoCredit({ credit, link }: { credit?: string | null; link?: string | null }) {
  if (!credit) return null;
  return (
    <Pressable
      onPress={() => link && Linking.openURL(link)}
      disabled={!link}
      accessibilityRole={link ? 'link' : undefined}
      accessibilityLabel={`Photo: ${credit}`}
      style={styles.wrap}>
      <ThemedText style={styles.text} numberOfLines={1}>
        Photo: {credit}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 8, bottom: 6, maxWidth: '60%', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  text: { color: '#ffffff', fontSize: 10, lineHeight: 13, opacity: 0.9 },
});
