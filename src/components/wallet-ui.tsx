import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CardProduct } from '@/lib/wallet';
import { cardArt, cardImage, type Mark, type Metal } from '@/lib/wallet-art';

import { ThemedText } from './themed-text';

/** A credit card drawn in code: its colour, issuer, name and a chip. Never a number. */
export function CardTile({
  card,
  width = 180,
  held,
  onPress,
  dimmed,
}: {
  card: CardProduct;
  width?: number;
  held?: boolean;
  onPress?: () => void;
  dimmed?: boolean;
}) {
  const art = cardArt(card);
  const image = cardImage(card);
  const [failed, setFailed] = useState(false);
  const showImage = !!image && !failed;
  const ink = art.ink === 'light' ? '#FFFFFF' : '#1C1E22';
  const height = width / 1.586;
  const small = width < 140;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: !!held } : undefined}
      accessibilityLabel={`${card.issuer} ${card.name}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.card,
        { width, height, borderRadius: width * 0.06, opacity: dimmed ? (hovered ? 0.85 : 0.5) : pressed ? 0.85 : 1 },
        hovered && { transform: [{ translateY: -2 }] },
        showImage && styles.cardImage,
      ]}>
      {showImage ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          accessibilityLabel={`${card.issuer} ${card.name}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <>
      <LinearGradient colors={art.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* A soft sheen across the top-left, like light on a metal card. */}
      <LinearGradient
        colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.cardInner, { padding: width * 0.07 }]}>
        <ThemedText numberOfLines={1} style={[styles.issuer, { color: ink, fontSize: small ? 8 : 10 }]}>
          {card.issuer.toUpperCase()}
        </ThemedText>
        <LinearGradient
          colors={['#F3DFA2', '#B99245']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: width * 0.15, height: width * 0.11, borderRadius: width * 0.02 }}
        />
        <ThemedText numberOfLines={2} style={[styles.cardName, { color: ink, fontSize: small ? 10 : 13, lineHeight: small ? 12 : 16 }]}>
          {card.name}
        </ThemedText>
      </View>
        </>
      )}
      {held && onPress ? <CheckDot /> : null}
    </Pressable>
  );
}

function CheckDot() {
  return (
    <View style={styles.check}>
      <ThemedText style={styles.checkText}>✓</ThemedText>
    </View>
  );
}

/**
 * A logo on a small white plate, so square marks and wide wordmarks sit evenly. Falls back to a
 * monogram in the brand's colour if there's no logo or it fails to load.
 */
export function MarkLogo({ mark, size = 40 }: { mark: Mark; size?: number }) {
  const [failed, setFailed] = useState(false);
  const wide = !!mark.logo && !failed && mark.wide;
  const square = !!mark.square;
  const plate = { width: Math.round(size * (wide ? 1.9 : square ? 1 : 1.4)), height: size, borderRadius: size * 0.22 };
  if (mark.logo && !failed) {
    return (
      <View style={[styles.logo, plate, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#0000001a' }]}>
        <Image
          source={{ uri: mark.logo }}
          style={wide ? { width: plate.width - size * 0.24, height: size * 0.62 } : square ? { width: size * 0.7, height: size * 0.7 } : { width: plate.width - size * 0.3, height: size * 0.72 }}
          contentFit="contain"
          onError={() => setFailed(true)}
        />
      </View>
    );
  }
  return (
    <View style={[styles.logo, plate, { backgroundColor: mark.color }]}>
      <ThemedText style={{ color: '#FFFFFF', fontWeight: '700', fontSize: size * (mark.text.length > 2 ? 0.28 : 0.36), letterSpacing: 0.5 }}>
        {mark.text}
      </ThemedText>
    </View>
  );
}

/** A status you hold, for the summary: the program's logo, its name, and the tier in its metal colour. */
export function StatusCard({ mark, program, tier, metal }: { mark: Mark; program: string; tier: string; metal: Metal }) {
  return (
    <View style={styles.statusCard}>
      <MarkLogo mark={mark} size={30} />
      <View style={{ flexShrink: 1 }}>
        <ThemedText numberOfLines={1} style={styles.statusProgram}>
          {program}
        </ThemedText>
        <View style={styles.statusTierRow}>
          <LinearGradient colors={metal.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statusDot} />
          <ThemedText numberOfLines={1} style={styles.statusTier}>
            {tier}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

/** Type a balance (and optionally when it expires). Saves when you leave the field. */
export function BalanceField({
  unit,
  balance,
  expires,
  onSave,
}: {
  unit: string;
  balance?: number;
  expires?: string;
  onSave: (balance: number, expires?: string) => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState(balance ? balance.toLocaleString('en-US') : '');
  const [exp, setExp] = useState(expires ?? '');
  const commit = (nextText = text, nextExp = exp) => {
    const n = Number(nextText.replace(/[^0-9]/g, '')) || 0;
    const e = /^\d{4}-\d{2}$/.test(nextExp) ? nextExp : undefined;
    if (n === (balance ?? 0) && e === expires) return;
    setText(n ? n.toLocaleString('en-US') : '');
    onSave(n, e);
  };
  const input = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }];
  return (
    <View style={styles.balanceRow}>
      <View style={{ flexGrow: 1, flexBasis: 140, gap: 2 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Balance ({unit})
        </ThemedText>
        <TextInput
          value={text}
          onChangeText={setText}
          onBlur={() => commit()}
          onSubmitEditing={() => commit()}
          inputMode="numeric"
          placeholder="0"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={`Balance in ${unit}`}
          style={[input, styles.balanceInput]}
        />
      </View>
      <View style={{ flexBasis: 110, flexGrow: 0, gap: 2 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Expires
        </ThemedText>
        <TextInput
          value={exp}
          onChangeText={setExp}
          onBlur={() => commit()}
          onSubmitEditing={() => commit()}
          placeholder="YYYY-MM"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Expiry month"
          maxLength={7}
          style={input}
        />
      </View>
    </View>
  );
}

/** A status tier as a small metal or gem badge. Unselected tiers in a picker are an outline. */
export function StatusBadge({ label, metal, outline, onPress, large }: { label: string; metal: Metal; outline?: boolean; onPress?: () => void; large?: boolean }) {
  const theme = useTheme();
  const pad = { paddingVertical: large ? 6 : 4, paddingHorizontal: large ? 12 : 10 };
  const body = outline ? (
    <View style={[styles.badge, pad, { borderWidth: 1, borderColor: theme.backgroundSelected }]}>
      <View style={[styles.swatch, { backgroundColor: metal.colors[1] }]} />
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  ) : (
    <LinearGradient colors={metal.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.badge, pad]}>
      <ThemedText type="smallBold" style={{ color: metal.ink, fontSize: large ? 14 : 12, lineHeight: large ? 18 : 16 }}>
        {label}
      </ThemedText>
    </LinearGradient>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: !outline }} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      {body}
    </Pressable>
  );
}

/** A program or membership you can add: logo, name, and what you hold. Dim until added. */
export function MarkTile({
  mark,
  title,
  subtitle,
  held,
  onPress,
  width,
  children,
}: {
  width?: number;
  mark: Mark;
  title: string;
  subtitle?: string;
  held: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.tile,
        width ? { width } : null,
        { backgroundColor: held ? theme.backgroundElement : 'transparent', borderColor: held ? 'transparent' : theme.backgroundSelected },
      ]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: held }}
        accessibilityLabel={title}
        style={({ pressed }) => [styles.tileHead, { opacity: pressed ? 0.7 : held ? 1 : 0.75 }]}>
        <MarkLogo mark={mark} size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
        <View style={[styles.toggle, held ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: theme.backgroundSelected }]}>
          <ThemedText style={[styles.toggleText, { color: held ? '#FFFFFF' : theme.textSecondary }]}>{held ? '✓' : '+'}</ThemedText>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    boxShadow: '0 6px 16px rgba(0,0,0,0.18)',
  },
  // Issuer art has its own rounded corners and edge, so no box shadow around it.
  cardImage: { boxShadow: 'none' },
  cardInner: { flex: 1, justifyContent: 'space-between' },
  issuer: { fontWeight: '700', letterSpacing: 1.2, opacity: 0.85, paddingRight: 24 },
  cardName: { fontWeight: '600' },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  checkText: { color: '#FFFFFF', fontSize: 11, lineHeight: 14, fontWeight: '800' },
  logo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: 180,
  },
  statusProgram: { color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 16 },
  statusTierRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusTier: { color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '700' },
  balanceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two + 2, paddingVertical: 6, fontSize: 15 },
  balanceInput: { fontVariant: ['tabular-nums'], fontWeight: '600' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, alignSelf: 'flex-start' },
  swatch: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: 'rgba(136,136,136,0.5)' },
  tile: { borderRadius: Spacing.three, borderWidth: 1, padding: Spacing.three, gap: Spacing.three },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  toggle: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  toggleText: { fontSize: 14, lineHeight: 18, fontWeight: '700' },
});
