import * as WebBrowser from 'expo-web-browser';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { logPartnerClick } from '@/lib/affiliate';
import { AMAZON_DISCLOSURE, amazonUrl, GEAR, GEAR_CHECKED, gearPicksFor, type GearId, type GearPick } from '@/lib/gear-picks';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/** On the web, a real <a> marked sponsored + nofollow (Amazon/Google rules for paid links), opening a new tab. */
const outAttrs = (url: string, sponsored: boolean) =>
  Platform.OS === 'web' ? ({ href: url, hrefAttrs: { target: '_blank', rel: sponsored ? 'sponsored nofollow noopener' : 'noopener' } } as object) : {};

const open = (url: string) => {
  // On the web the <a> itself opens the tab (keeps rel=sponsored); in the apps open an in-app browser.
  if (Platform.OS !== 'web') WebBrowser.openBrowserAsync(url).catch(() => undefined);
};

/**
 * "What we'd pack": 2–3 checked products for a gear guide or tool, each with "Check price on Amazon"
 * (no prices: Amazon only allows them from its API) and the Associates disclosure. Renders nothing when the
 * page has no picks. `pageKey` = how-to id or tool path (see GEAR_PICKS), or pass `picks` (+ `intro`) made for the page.
 */
export function GearPicks({ pageKey, picks: own, intro }: { pageKey?: string; picks?: GearPick[]; intro?: string }) {
  const theme = useTheme();
  const picks = own ?? (pageKey ? gearPicksFor(pageKey) : []);
  // Phones: no box inside a box, so the outer tint goes and the rows carry the shape.
  const phone = useWindowDimensions().width < 640;
  if (!picks.length) return null;
  return (
    <View style={phone ? styles.boxPhone : [styles.box, { backgroundColor: theme.backgroundElement }]}>
      <View style={{ gap: 2 }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          What we’d pack
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {intro ?? `${picks.length === 2 ? 'Two things' : 'Three things'} we’d buy for this, all with strong independent reviews.`}
        </ThemedText>
      </View>
      <View style={{ gap: Spacing.two }}>
        {picks.map((p) => (
          <PickRow key={p.name} p={p} />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {AMAZON_DISCLOSURE} Picks checked {GEAR_CHECKED}.
      </ThemedText>
    </View>
  );
}

function PickRow({ p }: { p: GearPick }) {
  const theme = useTheme();
  const phone = useWindowDimensions().width < 640;
  const url = amazonUrl(p);
  return (
    <View style={[styles.row, { backgroundColor: phone ? theme.backgroundElement : theme.background }]}>
      <LineIcon name={p.icon} color={Accent} size={20} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <ThemedText type="smallBold" style={{ fontSize: 15 }}>
          {p.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {p.why}
        </ThemedText>
        <View style={styles.links}>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              logPartnerClick(url, 'gear');
              open(url);
            }}
            {...outAttrs(url, true)}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Check price on Amazon ↗
            </ThemedText>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => open(p.reviews.url)} {...outAttrs(p.reviews.url, false)}>
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              Review: {p.reviews.label} ↗
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, padding: Spacing.three, gap: Spacing.three },
  boxPhone: { gap: Spacing.three },
  row: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderRadius: 12, alignItems: 'flex-start' },
  links: { gap: 2, alignItems: 'flex-start', maxWidth: '100%' },
});

/** Picks inside a gear guide (a `gear` block): just the rows; the page carries the disclosure once, at the top. */
export function GearPickList({ ids }: { ids: string[] }) {
  const picks = ids.flatMap((id): GearPick[] => (id in GEAR ? [GEAR[id as GearId]] : []));
  return (
    <View style={{ gap: Spacing.two }}>
      {picks.map((p) => (
        <PickRow key={p.name} p={p} />
      ))}
    </View>
  );
}

/** The one-line Associates note a gear guide shows under its title. */
export function AmazonNote() {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {AMAZON_DISCLOSURE}
    </ThemedText>
  );
}
