import { Component, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { isChunkLoadError, reloadForNewVersion } from '@/lib/chunk-reload';

export { isChunkLoadError, reloadForNewVersion };

export function ErrorScreen({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const newVersion = isChunkLoadError(error);
  const reload = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.reload();
    else onRetry?.();
  };
  return (
    <View style={styles.wrap}>
      <ThemedText type="subtitle">{newVersion ? 'A new version is ready' : 'Something went wrong'}</ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.body}>
        {newVersion
          ? 'The site was just updated. Reload to get the latest version.'
          : "This page hit a problem while loading. Try again, and if it keeps happening, reload the page."}
      </ThemedText>
      <View style={styles.actions}>
        {!newVersion && onRetry ? (
          <Pressable onPress={onRetry} style={styles.secondary} accessibilityRole="button">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Try again
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable onPress={reload} style={styles.primary} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
            Reload page
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

type Props = { children: ReactNode; resetKey?: string };
/** `at` is the page (resetKey) the crash happened on, so the error only clears once they leave it. */
type State = { error: unknown; at?: string };

/**
 * Catches a crash in one page so the rest of the site (header, navigation) keeps working, instead
 * of React unmounting everything and leaving a white page. When resetKey changes (the person
 * navigates elsewhere) the error clears and the page renders again.
 *
 * A crash often happens on the very render that arrives at a new page, so the key has already
 * changed by then. The page the crash belongs to is remembered and the error clears only when the
 * key moves away from it. (Comparing with the previous key cleared such errors at once, which
 * remounted every page and silently dropped the person on the front page.)
 */
export class PageErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error, at: undefined };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (!state.error) return null;
    if (state.at === undefined) return { at: props.resetKey ?? '' };
    if (state.at !== (props.resetKey ?? '')) return { error: null, at: undefined };
    return null;
  }

  componentDidCatch(error: unknown) {
    console.error('[page error]', error);
    if (isChunkLoadError(error)) reloadForNewVersion();
  }

  retry = () => this.setState({ error: null });

  render() {
    if (this.state.error) return <ErrorScreen error={this.state.error} onRetry={this.retry} />;
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    gap: Spacing.two,
  },
  body: { textAlign: 'center', maxWidth: 420 },
  actions: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.three },
  primary: {
    backgroundColor: Accent,
    borderRadius: 999,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  secondary: {
    borderColor: Accent,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
});
