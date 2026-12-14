/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
/** Sheets and dialogs. */
export const MaxContentWidth = 800;
/** Every page's width, matching the site header so edges line up with the nav. */
export const WideContentWidth = 1180;

/** Placeholder brand colour until a real brand exists. */
export const Accent = '#0E9F8B';
/** Light tint of the accent, for icon circles and tags. */
export const AccentTint = '#E2F4F1';
/** Destructive actions and errors. */
export const Danger = '#D93F3F';

/**
 * Corner radii. Buttons (things that do something) are squarer than pills and chips (things you pick),
 * so the two never look alike. See Button, Chip and Segmented in components/ui.tsx.
 */
export const Radius = { button: 10, control: 10, pill: 999 } as const;

/** Fallback cover gradients for trips without a photo, picked by trip id. */
export const CoverGradients: [string, string][] = [
  ['#0E9F8B', '#0B5D73'],
  ['#F08A5D', '#B83B5E'],
  ['#4F7CAC', '#2E3F6E'],
  ['#E9B949', '#D9622B'],
  ['#6A9C78', '#2F5D50'],
  ['#9B6FCF', '#4B3A8C'],
];

export function coverGradient(id: string): [string, string] {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return CoverGradients[Math.abs(h) % CoverGradients.length];
}
