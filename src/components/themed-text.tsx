import { createContext, useContext, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  title: {
    fontSize: 48,
    fontWeight: 600,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontWeight: 600,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});

/**
 * Makes a Text a real heading: <h1>…<h3> on the web (react-native-web turns role="heading" + aria-level
 * into hN), a header for screen readers in the apps. Search engines read a page's outline from these, so
 * each page has one level 1 (its title), sections are 2 and things inside a section are 3.
 * Usage: <ThemedText {...heading(1)} style={…}>Title</ThemedText>
 */
export const heading = (level: 1 | 2 | 3 | 4) => ({ role: 'heading', 'aria-level': level }) as unknown as Pick<TextProps, 'role'>;

/**
 * The heading level a section title should use where it sits: 2 at the top of a page, 3 inside a section
 * that already has an h2 (CitySection, ArticleColumns and Shelf wrap their contents in the next level).
 */
const HeadingDepth = createContext<2 | 3 | 4>(2);
export const useHeadingLevel = () => useContext(HeadingDepth);
export function HeadingLevel({ level, children }: { level: 2 | 3 | 4; children: ReactNode }) {
  return <HeadingDepth.Provider value={level}>{children}</HeadingDepth.Provider>;
}
/** The level below this one, for wrapping a section's contents. */
export const below = (level: 1 | 2 | 3 | 4): 2 | 3 | 4 => (level >= 3 ? 4 : ((level + 1) as 2 | 3));
