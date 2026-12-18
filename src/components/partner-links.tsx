// Partner links that aren't bookings: travel eSIMs and flight-delay claims companies. Quiet, with the facts that
// matter (what it costs), and always after the free way of doing it ourselves.
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner, type LinkSource } from '@/lib/affiliate';
import { CLAIM_SERVICES } from '@/lib/claim-services';
import { esimLinks } from '@/lib/esim-links';

import { BookLinks } from './book-links-row';
import { ThemedText } from './themed-text';

/** "Airalo ↗ · Saily ↗ · Yesim ↗ …": partner eSIM pages for a country (each seller's main page without one). */
export function EsimLinks({ code, source, max }: { code?: string | null; source: LinkSource; max?: number }) {
  const links = esimLinks(code).slice(0, max);
  return <BookLinks links={links.map((l) => ({ label: l.name, url: l.url }))} source={source} />;
}

/** The same sellers with a word on each, for the eSIM how-to and the phone tool. */
export function EsimSellerList({ code, source }: { code?: string | null; source: LinkSource }) {
  return (
    <View style={{ gap: Spacing.two }}>
      {esimLinks(code).map((l) => (
        <Pressable key={l.id} onPress={() => openPartner(l.url, source)} accessibilityRole="link" hitSlop={4} style={styles.line}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            {l.name} ↗
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            {l.note}
          </ThemedText>
        </Pressable>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        We may earn a commission if you buy through these links. It doesn’t change the price.
      </ThemedText>
    </View>
  );
}

/**
 * "Rather not chase it yourself?": AirHelp and Compensair with their fees. Shown after the free way (claim on the
 * airline's site), on the rights sheet, the compensation checker and the delays how-to.
 */
export function ClaimServices({ source }: { source: LinkSource }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Rather not chase it yourself?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        A claims company deals with the airline for you, and goes to court if needed. You pay nothing if they lose; if they win they keep a share.
      </ThemedText>
      {CLAIM_SERVICES.map((s) => (
        <Pressable key={s.id} onPress={() => openPartner(s.url, source)} accessibilityRole="link" hitSlop={4} style={styles.line}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            {s.name} ↗
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            keeps {s.fee}, {s.legal}
          </ThemedText>
        </Pressable>
      ))}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        Fees from each company’s own fee page. We may earn a commission if you use them; it doesn’t change their fee.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'baseline', flexWrap: 'wrap' },
});
