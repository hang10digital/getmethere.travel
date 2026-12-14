import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { curatedCover } from '@/lib/city-photos';

import { LineIcon, type LineIconName } from './line-icon';
import { PhotoCredit } from './photo-credit';
import { ThemedText } from './themed-text';

/** Hand-picked city covers that make you want to go somewhere. One is picked per visit. */
const PHOTO_CITIES = ['queenstown', 'cartagena', 'kyoto', 'san diego', 'lisbon', 'amsterdam'];

const BENEFITS: { icon: LineIconName; text: string }[] = [
  { icon: 'calendar', text: 'Flights, stays and plans together, day by day' },
  { icon: 'users', text: 'Plan with friends: invite them, vote on ideas, split costs' },
  { icon: 'lightbulb', text: 'Ideas from real trips, city guides and local events' },
  { icon: 'wallet', text: 'Your points, cards and lounges in one wallet' },
];

/** Under this width the photo becomes a banner above the form. */
const SPLIT_MIN = 820;

/**
 * The sign-in, create account and password pages: a travel photo with a short pitch on one side and a
 * narrow form card on the other. On phones the photo shrinks to a banner over the form.
 */
export function AuthLayout({ children, note }: { children: ReactNode; note?: string }) {
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_MIN;
  return split ? (
    <View style={styles.split}>
      <AuthPhoto tall note={note} />
      <View style={styles.formSide}>
        <View style={styles.formCol}>{children}</View>
      </View>
    </View>
  ) : (
    <View style={{ gap: Spacing.four }}>
      <AuthPhoto note={note} />
      <View style={styles.formCol}>{children}</View>
    </View>
  );
}

function AuthPhoto({ tall, note }: { tall?: boolean; note?: string }) {
  const [cover] = useState(() => curatedCover(PHOTO_CITIES[Math.floor(Math.random() * PHOTO_CITIES.length)]));
  return (
    <View style={[styles.photo, tall ? styles.photoTall : styles.photoBanner]}>
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {cover ? <Image source={{ uri: cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /> : null}
      <LinearGradient
        colors={['rgba(0,0,0,0.10)', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.78)']}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.pitch, !tall && styles.pitchBanner]}>
        <ThemedText style={styles.kicker}>{note ? note.toUpperCase() : 'FREE TO START · NO CARD NEEDED'}</ThemedText>
        <ThemedText style={[styles.pitchTitle, !tall && styles.pitchTitleBanner]}>Every trip, planned in one place.</ThemedText>
        {tall ? (
          <View style={styles.benefits}>
            {BENEFITS.map((b) => (
              <View key={b.icon} style={styles.benefit}>
                <View style={styles.benefitIcon}>
                  <LineIcon name={b.icon} size={16} color="#ffffff" />
                </View>
                <ThemedText style={styles.benefitText}>{b.text}</ThemedText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <PhotoCredit credit={cover?.credit} link={cover?.link} />
    </View>
  );
}

/** The friendly heading over the form. */
export function AuthHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText style={styles.heading}>{title}</ThemedText>
      <ThemedText themeColor="textSecondary">{sub}</ThemedText>
    </View>
  );
}

/**
 * A roomy form field for the auth pages. No character counter until someone gets near the limit (an
 * email box saying 0/254 is noise). `action` sits at the right of the label row, e.g. "Forgot password?".
 * Password fields get a Show / Hide toggle.
 */
export function AuthField({ label, action, secureTextEntry, ...props }: TextInputProps & { label: string; action?: ReactNode }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const n = props.value?.length ?? 0;
  const max = props.maxLength;
  const nearMax = !!max && n >= max * 0.85;
  return (
    <View style={{ gap: Spacing.one + 2 }}>
      <View style={styles.labelRow}>
        <ThemedText type="smallBold">{label}</ThemedText>
        {nearMax ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            {n}/{max}
          </ThemedText>
        ) : (
          action
        )}
      </View>
      <View
        style={[
          styles.inputWrap,
          { borderColor: focused ? Accent : theme.backgroundSelected, backgroundColor: theme.background },
          focused && Platform.OS === 'web' ? ({ boxShadow: `0 0 0 3px ${Accent}33` } as object) : null,
        ]}>
        <TextInput
          placeholderTextColor={theme.textSecondary}
          {...props}
          secureTextEntry={secureTextEntry && !shown}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, { color: theme.text }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
        />
        {secureTextEntry ? (
          <Pressable onPress={() => setShown((s) => !s)} hitSlop={8} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} style={styles.reveal}>
            <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
              {shown ? 'Hide' : 'Show'}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** A small green text link, e.g. "Forgot password?" or "Back to sign in". */
export function AuthLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="link">
      <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** A tinted box for good news ("Check your email") or context ("You're joining Jess's trip"). */
export function AuthNotice({ children }: { children: ReactNode }) {
  return (
    <View style={[styles.notice, { backgroundColor: Accent + '1A', borderColor: Accent + '55' }]}>
      <ThemedText type="small">{children}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: Spacing.five, alignItems: 'stretch', minHeight: 640 },
  formSide: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: Spacing.four },
  formCol: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: Spacing.three },
  photo: { overflow: 'hidden', borderRadius: 20, position: 'relative' },
  photoTall: { flex: 1.1, minHeight: 640 },
  photoBanner: { height: 190 },
  pitch: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.five, gap: Spacing.two },
  pitchBanner: { padding: Spacing.four, paddingBottom: Spacing.four + 6 },
  kicker: { color: '#ffffff', opacity: 0.85, fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1 },
  pitchTitle: { color: '#ffffff', fontSize: 38, lineHeight: 44, fontWeight: '800', maxWidth: 460 },
  pitchTitleBanner: { fontSize: 26, lineHeight: 31 },
  benefits: { gap: Spacing.two + 2, marginTop: Spacing.three, marginBottom: Spacing.three },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  benefitIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  benefitText: { color: '#ffffff', fontSize: 15, lineHeight: 20, flexShrink: 1 },
  heading: { fontSize: 30, lineHeight: 36, fontWeight: '800' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 20 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: Radius.control },
  input: { flex: 1, minHeight: 48, paddingHorizontal: Spacing.three, fontSize: 16 },
  reveal: { paddingHorizontal: Spacing.three, height: 48, justifyContent: 'center' },
  notice: { borderWidth: 1, borderRadius: Radius.control, padding: Spacing.three },
});
