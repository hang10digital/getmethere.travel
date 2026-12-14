import { Component, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';

/**
 * Each page's code is downloaded the first time you open it. After a new deploy the old files are
 * gone, so a tab that was open before the deploy can't load pages it hasn't visited yet. These are
 * the errors that shows up as; a full reload picks up the new version and fixes it.
 */
export function isChunkLoadError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const { name, message } = error as { name?: string; message?: string };
  const text = `${name ?? ''} ${message ?? ''}`;
  return (
    name === 'AsyncRequireError' ||
    name === 'ChunkLoadError' ||
    /Loading module .* failed/i.test(text) ||
    /Requiring unknown module/i.test(text) ||
    /Unexpected token '<'/i.test(text) ||
    /Failed to fetch dynamically imported module/i.test(text) ||
    /Importing a module script failed/i.test(text)
  );
}

const RELOAD_KEY = 'gmt-reloaded-for-new-version';

/** Reload the page to pick up the new version, at most once a minute so a real outage can't loop. */
export function reloadForNewVersion(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage can be blocked; reload anyway, the browser will stop a tight loop.
  }
  window.location.reload();
  return true;
}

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
