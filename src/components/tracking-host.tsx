import { Link, usePathname } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTabBarSpace } from '@/components/main-nav';
import { useSiteSetting } from '@/lib/site-settings';
import { getConsent, getSelfMark, needsConsent, onConsentChange, setConsent, startTracking, trackPageChange } from '@/lib/tracking';

/**
 * Root layout: loads the tracking tags from Admin → Tracking (website only), tells Tag Manager about page
 * changes, and shows the cookie banner when the admin asks visitors first and this browser hasn't answered.
 */
export function TrackingHost() {
  const tracking = useSiteSetting('tracking');
  const pathname = usePathname();
  const consent = useSyncExternalStore(onConsentChange, getConsent, () => null);
  // Starts once (when on and allowed), then tells Tag Manager about each page change.
  useEffect(() => {
    startTracking(tracking);
    trackPageChange(pathname);
  }, [tracking, consent, pathname]);

  if (Platform.OS !== 'web' || !needsConsent(tracking) || consent || getSelfMark() === 'admin') return null;
  // Admin pages never ask (and admins aren't tracked anyway).
  if (pathname.startsWith('/admin')) return null;
  return <CookieBanner />;
}

function CookieBanner() {
  const theme = useTheme();
  const tabSpace = useTabBarSpace();
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { bottom: Spacing.three + tabSpace, backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Cookies</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        We&apos;d like to use analytics and advertising cookies (Google, Meta) to see how the site is used and measure our ads. You can say no and
        everything still works.{' '}
        <Link href="/legal/cookies">
          <ThemedText type="small" style={{ textDecorationLine: 'underline' }}>
            More
          </ThemedText>
        </Link>
      </ThemedText>
      <View style={styles.buttons}>
        <Button label="Accept" onPress={() => setConsent('yes')} />
        <Button label="No thanks" variant="secondary" onPress={() => setConsent('no')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: Spacing.three,
    maxWidth: 440,
    right: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
    borderRadius: 14,
    borderWidth: 1,
    zIndex: 50,
    boxShadow: '0 6px 24px rgba(0,0,0,0.16)',
  },
  buttons: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
});
