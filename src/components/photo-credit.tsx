import { Linking, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { ThemedText } from './themed-text';

/**
 * A photographer's credit in small text at the bottom right of a hero photo, so it takes no line of its
 * own under the photo. On phones it moves to the top right corner instead, so the title and its line
 * under it can sit right at the bottom of the photo without running into it. Put it inside the photo's
 * (relatively placed) view. Tapping it opens the source.
 */
export function PhotoCredit({ credit, link }: { credit?: string | null; link?: string | null }) {
  const phone = useWindowDimensions().width < 640;
  if (!credit) return null;
  return (
    <Pressable
      onPress={() => link && Linking.openURL(link)}
      disabled={!link}
      accessibilityRole={link ? 'link' : undefined}
      accessibilityLabel={`Photo: ${credit}`}
      style={phone ? styles.wrapTop : styles.wrap}>
      <ThemedText style={styles.text} numberOfLines={1}>
        Photo: {credit}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 8, bottom: 6, maxWidth: '60%', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  wrapTop: { position: 'absolute', right: 8, top: 8, maxWidth: '55%', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  text: { color: '#ffffff', fontSize: 10, lineHeight: 13, opacity: 0.9 },
});
