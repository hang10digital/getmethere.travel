import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fullName, KIND_TITLES, rewardsMark, type RewardsKind, type RewardsProgram } from '@/lib/rewards';

/** Digits only, so "60,000" and "60000" both read. */
export const parseAmount = (s: string) => {
  const n = Number(s.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** A small labelled number box: "Cash price", "$", "600". */
export function NumberField({ label, value, onChange, prefix, suffix, placeholder, width = 150 }: { label: string; value: string; onChange: (v: string) => void; prefix?: string; suffix?: string; placeholder?: string; width?: number }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6, width }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={[styles.box, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        {prefix ? <ThemedText themeColor="textSecondary">{prefix}</ThemedText> : null}
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^\d.,]/g, '').slice(0, 12))}
          inputMode="decimal"
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={label}
          style={[styles.input, { color: theme.text }]}
        />
        {suffix ? <ThemedText themeColor="textSecondary">{suffix}</ThemedText> : null}
      </View>
    </View>
  );
}

/**
 * Picks one program. Closed, it's a single pill with the program's logo; open, the programs show as
 * chips in their groups (airlines, hotels, card points), so the page stays calm until it's needed.
 */
export function ProgramPicker({ label, programs, value, onChange }: { label: string; programs: RewardsProgram[]; value: string; onChange: (id: string) => void }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = programs.find((p) => p.id === value);
  const kinds = (['airline', 'hotel', 'card'] as RewardsKind[]).filter((k) => programs.some((p) => p.kind === k));
  return (
    <View style={{ gap: 6 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current ? fullName(current) : 'choose'}`}
        onPress={() => setOpen((o) => !o)}
        style={[styles.pick, { borderColor: open ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
        {current ? <MarkLogo mark={rewardsMark(current)} size={24} /> : null}
        <ThemedText style={{ flexShrink: 1 }} numberOfLines={1}>
          {current ? fullName(current) : 'Choose a program'}
        </ThemedText>
        <ThemedText themeColor="textSecondary">{open ? '▴' : '▾'}</ThemedText>
      </Pressable>
      {open ? (
        <View style={[styles.menu, { borderColor: theme.backgroundSelected }]}>
          {kinds.map((k) => (
            <View key={k} style={{ gap: Spacing.two }}>
              <ThemedText type="small" themeColor="textSecondary">
                {KIND_TITLES[k]}
              </ThemedText>
              <View style={styles.chips}>
                {programs
                  .filter((p) => p.kind === k)
                  .map((p) => (
                    <LogoChip
                      key={p.id}
                      program={p}
                      selected={p.id === value}
                      onPress={() => {
                        onChange(p.id);
                        setOpen(false);
                      }}
                    />
                  ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** A program pill with its logo: picked ones get the accent ring and tint. */
export function LogoChip({ program, selected, onPress }: { program: RewardsProgram; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.logoChip, { borderColor: selected ? Accent : theme.backgroundSelected, backgroundColor: selected ? `${Accent}1f` : 'transparent' }, pressed && { opacity: 0.8 }]}>
      <MarkLogo mark={rewardsMark(program)} size={20} />
      <ThemedText type="small" style={{ fontWeight: selected ? '600' : '400' }} numberOfLines={1}>
        {fullName(program)}
      </ThemedText>
    </Pressable>
  );
}

/** A few programs as tiles with their logos (the card points picker on the transfer calculator). */
export function ProgramTiles({ programs, value, onChange, sub }: { programs: RewardsProgram[]; value: string; onChange: (id: string) => void; sub?: (p: RewardsProgram) => string | undefined }) {
  const theme = useTheme();
  return (
    <View style={styles.tiles}>
      {programs.map((p) => {
        const on = p.id === value;
        return (
          <Pressable
            key={p.id}
            onPress={() => onChange(p.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={fullName(p)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.tile,
              { borderColor: on ? Accent : theme.backgroundSelected, backgroundColor: on ? `${Accent}1f` : hovered ? theme.backgroundElement : theme.background },
              on && styles.tileOn,
              pressed && { opacity: 0.85 },
            ]}>
            <MarkLogo mark={rewardsMark(p)} size={30} />
            <ThemedText type="smallBold" numberOfLines={2} style={{ fontSize: 13, lineHeight: 17 }}>
              {p.name}
            </ThemedText>
            {sub?.(p) ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, lineHeight: 15 }}>
                {sub(p)}
              </ThemedText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The calculator's answer, in the quiet accent box. */
export function Answer({ big, lines }: { big: string; lines: string[] }) {
  return (
    <View style={[styles.answer, { backgroundColor: AccentTint }]} accessibilityLiveRegion="polite">
      <ThemedText type="subtitle" style={{ color: '#0B3B35', fontSize: 22, lineHeight: 28 }}>
        {big}
      </ThemedText>
      {lines.map((l) => (
        <ThemedText key={l} type="small" style={{ color: '#0B3B35' }}>
          {l}
        </ThemedText>
      ))}
    </View>
  );
}

/** A calculator card: title, one-line note, then its fields and answer. */
export function ToolCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={{ gap: 4 }}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

export const pointsStyles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, alignItems: 'flex-end' },
});

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  input: { flex: 1, fontSize: 16, minWidth: 0, height: 42 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44, alignSelf: 'flex-start', maxWidth: '100%' },
  menu: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  logoChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingLeft: 5, paddingRight: 12, height: 34 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { flexGrow: 1, flexBasis: 110, maxWidth: 160, minHeight: 92, borderWidth: 1, borderRadius: 12, padding: 10, gap: 6 },
  tileOn: { borderWidth: 2, padding: 9 },
  answer: { borderRadius: 14, padding: Spacing.three, gap: 4 },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three, height: '100%' },
});
