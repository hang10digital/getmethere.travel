import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useSiteBanner, type SiteBanner } from '@/lib/site-settings';

const DISMISS_KEY = 'site-banner-dismissed';
const bannerId = (b: SiteBanner) => `${b.text}|${b.href ?? ''}`;

function dismissed(): string | null {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

/** Opens a banner link: a page here (/pricing) or another site (https://…). */
export function openBannerLink(href: string) {
  if (href.startsWith('https://')) void Linking.openURL(href);
  else router.push(href as never);
}

/**
 * The site-wide banner an admin sets in Admin → Messages: one line under the header on every page, with an
 * optional link, until its last day. People can close it; a new message shows again.
 */
export function SiteBannerBar() {
  const banner = useSiteBanner();
  const [closed, setClosed] = useState<string | null>(dismissed);
  if (!banner || closed === bannerId(banner)) return null;
  return <BannerLine banner={banner} onClose={() => {
    const id = bannerId(banner);
    setClosed(id);
    try {
      if (Platform.OS === 'web') localStorage.setItem(DISMISS_KEY, id);
    } catch {
      // Closed for this visit only.
    }
  }} />;
}

/** The banner itself (also the preview in Admin → Messages). */
export function BannerLine({ banner, onClose }: { banner: SiteBanner; onClose?: () => void }) {
  const warn = banner.tone === 'warning';
  const bg = warn ? '#FFF4D6' : '#E6F6F2';
  const fg = warn ? '#6B4E00' : '#0B5E4F';
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: bg, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two }}>
      <ThemedText type="small" style={{ color: fg, flexShrink: 1, textAlign: 'center' }}>
        {banner.text}
        {banner.href ? (
          <ThemedText type="small" style={{ color: warn ? fg : Accent, fontWeight: '700' }} onPress={() => openBannerLink(banner.href!)}>
            {`  ${banner.linkLabel?.trim() || 'Learn more'} →`}
          </ThemedText>
        ) : null}
      </ThemedText>
      {onClose ? (
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close the banner" hitSlop={10}>
          <ThemedText type="smallBold" style={{ color: fg }}>
            ✕
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}
