import { Link, router, usePathname, type Href } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { previousPage } from '@/lib/nav-trail';

import { ThemedText } from './themed-text';

/** Pulls a detail page's cover up toward the top of the page (the back link now lives on the photo). */
export const heroUp = { marginTop: -Spacing.two } as const;

const hrefPath = (h: Href) => (typeof h === 'string' ? h : (h as { pathname: string }).pathname).split('?')[0];

/**
 * The strip across the top of a detail page's cover photo: a back button on the left and admin buttons
 * on the right (`children`). The first of `links` is the page's logical parent ("← San Diego"); when the
 * visitor came from somewhere else inside the app (a trip, a search, a list) the button says that instead
 * and goes back there. Any further `links` stay as extra shortcuts. Put it inside the photo's wrapper View.
 */
export function HeroTop({ links, children }: { links: { label: string; href: Href }[]; children?: React.ReactNode }) {
  const here = usePathname();
  const prev = previousPage(here);
  const parent = links[0];
  const smart = prev && parent && prev.path !== hrefPath(parent.href) ? prev : undefined;
  const rest = links.slice(1);
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={styles.links} pointerEvents="box-none">
        {smart ? (
          <Pressable accessibilityRole="link" accessibilityLabel={`Back to ${smart.label}`} style={styles.pill} onPress={() => (router.canGoBack() ? router.back() : router.push(smart.path as Href))}>
            <ThemedText type="small" style={styles.label} numberOfLines={1}>
              ← {smart.label}
            </ThemedText>
          </Pressable>
        ) : parent ? (
          <Pill label={parent.label} href={parent.href} />
        ) : null}
        {rest.map((l) => (
          <Pill key={l.label} label={l.label} href={l.href} />
        ))}
      </View>
      {children ? <View style={styles.right}>{children}</View> : null}
    </View>
  );
}

/**
 * A quiet "← Back" line for pages without a cover photo: says where the visitor came from inside the app,
 * or falls back to the page's logical parent.
 */
export function BackLink({ parent, same = [] }: { parent: { label: string; href: Href }; same?: string[] }) {
  const here = usePathname();
  const prev = previousPage(here);
  // `same` lists other addresses of the parent (a profile is also /u/<handle>): those keep the parent's name.
  const smart = prev && prev.path !== hrefPath(parent.href) && !same.includes(prev.path) ? prev : undefined;
  const label = smart ? smart.label : parent.label;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Back to ${label}`}
      hitSlop={8}
      style={{ alignSelf: 'flex-start' }}
      onPress={() => (smart ? (router.canGoBack() ? router.back() : router.push(smart.path as Href)) : router.push(parent.href))}>
      <ThemedText type="small" themeColor="textSecondary">
        ← {label}
      </ThemedText>
    </Pressable>
  );
}

function Pill({ label, href }: { label: string; href: Href }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={styles.pill}>
        <ThemedText type="small" style={styles.label} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, padding: Spacing.three, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, flexShrink: 1 },
  right: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'flex-end', flexShrink: 1 },
  // Solid enough to read on a bright sky or a snowy photo, with a blur on the web.
  pill: {
    backgroundColor: 'rgba(15,15,15,0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as object) : null),
  },
  label: { color: '#ffffff', fontWeight: '700' },
});
