import type { ViewStyle } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

const NONE: ViewStyle = {};
const DARK: ViewStyle = { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' };

/**
 * A faint 1px outline for popups (pop-ups, bottom sheets, menus) in dark mode, so a black box stands out
 * from a black page (Mark, 2026-12-16). Nothing in light mode, where the shadow and backdrop do the job.
 * Put it last in the popup box's style.
 */
export function usePopupEdge(): ViewStyle {
  return useColorScheme() === 'dark' ? DARK : NONE;
}
