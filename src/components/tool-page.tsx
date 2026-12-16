import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { BackLink } from './hero-top';
import { ThemedText } from './themed-text';
import { Card } from './ui';

/** Shared frame for a Resources tool: back link, title, one-line intro, the tool in a card, then notes below. */
export function ToolPage({ title, intro, children, notes }: { title: string; intro: string; children: ReactNode; notes?: ReactNode }) {
  return (
    <View style={{ gap: Spacing.four, maxWidth: 860 }}>
      <BackLink parent={{ label: 'Tools', href: '/resources/tools' }} title={title} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText style={{ fontSize: 34, lineHeight: 40, fontWeight: '800' }}>{title}</ThemedText>
        <ThemedText themeColor="textSecondary">{intro}</ThemedText>
      </View>
      <Card style={{ gap: Spacing.three }}>{children}</Card>
      {notes ? <View style={{ gap: Spacing.three }}>{notes}</View> : null}
    </View>
  );
}

/** A big number with a small label under it. */
export function Stat({ big, label }: { big: string; label: string }) {
  return (
    <View style={{ gap: 2, minWidth: 130 }}>
      <ThemedText style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{big}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}
