import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Chip, Field } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { APP_HELP, HELP_GROUPS, matchAppHelp, planGateLabel, POPULAR_HELP, type AppHelp, type HelpGroup } from '@/lib/app-help';
import { askInBubble } from '@/lib/ask-bubble';

/**
 * Help & support's quick answers: the app help map (lib/app-help.ts, the same one Ask AI answers from) as a
 * search box and topics. Popular questions show first; typing finds the matching lines.
 */
export function HelpAnswers({ signedIn }: { signedIn: boolean }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<HelpGroup | null>(null);
  const phone = useWindowDimensions().width < 640;
  const q = query.trim();
  const found: AppHelp[] = q
    ? matchAppHelp(q, 6).map((m) => m.help)
    : group
      ? APP_HELP.filter((h) => h.group === group)
      : POPULAR_HELP.map((id) => APP_HELP.find((h) => h.id === id)).filter((h): h is AppHelp => !!h);
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Quick answers</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Where things are and how they work. {signedIn ? 'Or ask ✨ AI: questions about the app are free.' : ''}
        </ThemedText>
      </View>
      <Field label="Search help" value={query} onChangeText={setQuery} placeholder="e.g. share a trip, Known Traveler Number, delete account" maxLength={100} />
      {!q ? (
        // Phones: one swipe row of topics, not four lines of chips.
        <ScrollView horizontal={phone} scrollEnabled={phone} showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, phone && { flexWrap: 'nowrap' }]}>
          <Chip label="Popular" selected={!group} onPress={() => setGroup(null)} />
          {HELP_GROUPS.map((g) => (
            <Chip key={g.id} label={g.label} selected={group === g.id} onPress={() => setGroup(g.id)} />
          ))}
        </ScrollView>
      ) : null}
      {found.length ? (
        <View style={{ gap: Spacing.two }}>
          {found.map((h) => (
            <HelpRow key={h.id} help={h} />
          ))}
        </View>
      ) : (
        <Card>
          <ThemedText type="small" themeColor="textSecondary">
            Nothing in quick answers for that.{' '}
            {signedIn ? (
              <ThemedText type="small" style={{ color: Accent }} onPress={() => askInBubble(q)}>
                Ask ✨ AI
              </ThemedText>
            ) : null}
            {signedIn ? ' or send' : 'Send'} us a note below.
          </ThemedText>
        </Card>
      )}
    </View>
  );
}

function HelpRow({ help }: { help: AppHelp }) {
  const theme = useTheme();
  const gate = planGateLabel(help.plans);
  return (
    <View style={[styles.row, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.rowHead}>
        <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
          {help.ask}
        </ThemedText>
        <Link href={help.path as Href} asChild>
          <Pressable hitSlop={8} accessibilityRole="link" accessibilityLabel={`Open ${help.title}`}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Open →
            </ThemedText>
          </Pressable>
        </Link>
      </View>
      <ThemedText type="small">{help.how}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {help.where}
        {gate ? ` · ${gate.replace(/^the /, 'The ')}` : ''}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  row: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: 4 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three },
});
