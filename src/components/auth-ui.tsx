import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { curatedCover } from '@/lib/city-photos';

import { LineIcon, type LineIconName } from './line-icon';
import { heading, ThemedText } from './themed-text';

/**
 * Places to make people want to go somewhere, from the hand-picked city covers (freely licensed, credited).
 * The panel crossfades through them; each shows where it is.
 */
const SLIDES: { city: string; place: string }[] = [
  { city: 'santorini', place: 'Oia, Santorini, Greece' },
  { city: 'banff', place: 'Moraine Lake, Banff, Canada' },
  { city: 'kyoto', place: 'Kinkaku-ji, Kyoto, Japan' },
  { city: 'queenstown', place: 'Lake Wakatipu, Queenstown, New Zealand' },
  { city: 'bali', place: 'Pura Ulun Danu Bratan, Bali, Indonesia' },
  { city: 'cape town', place: 'Table Mountain, Cape Town, South Africa' },
  { city: 'venice', place: 'Rialto Bridge, Venice, Italy' },
  { city: 'rio de janeiro', place: 'Sugarloaf Mountain, Rio de Janeiro, Brazil' },
];
const SLIDE_MS = 6000;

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
  const slides = useMemo(() => SLIDES.map((sl) => ({ ...sl, cover: curatedCover(sl.city) })).filter((sl) => sl.cover), []);
  const n = slides.length;
  const [at, setAt] = useState(() => Math.floor(Math.random() * SLIDES.length));
  const [paused, setPaused] = useState(false);
  const index = n ? at % n : 0;
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % n), SLIDE_MS);
    return () => clearTimeout(t);
  }, [at, paused, n]);
  const current = slides[index];
  const web = Platform.OS === 'web';
  return (
    <View
      style={[styles.photo, tall ? styles.photoTall : styles.photoBanner]}
      {...(web ? ({ onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false) } as object) : {})}>
      <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {slides.map((sl, i) => (
        <View
          key={sl.city}
          style={[StyleSheet.absoluteFill, { opacity: i === index ? 1 : 0 }, web ? ({ transition: 'opacity 900ms ease' } as object) : null]}
          pointerEvents="none"
          accessibilityElementsHidden={i !== index}>
          {/* Only the current photo and the next one load, so the slider doesn't fetch all eight up front. */}
          {i === index || i === (index + 1) % n ? <Image source={{ uri: sl.cover!.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /> : null}
        </View>
      ))}
      {/* The text card sits up in the sky, where most of these photos are plain, so the landmark below stays
          clear: a shade at the top under the card, a light one at the bottom for the place name. */}
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.12)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']}
        locations={[0, 0.4, 0.75, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.glass, !tall && styles.glassBanner, web ? ({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as object) : null]}>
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
      {/* Bottom: where it is, the dots and the photo credit, small, so the landmark shows. */}
      <View style={[styles.bottomRow, !tall && styles.bottomRowBanner]}>
        {current ? (
          <View style={styles.placeRow}>
            <View style={styles.placePill}>
              <LineIcon name="pin" size={13} color="#ffffff" />
              <ThemedText style={styles.placeText} numberOfLines={1}>
                {current.place}
              </ThemedText>
            </View>
          </View>
        ) : null}

        <View style={styles.glassFoot}>
          {n > 1 ? (
            <View style={styles.dots}>
              {slides.map((sl, i) => (
                <Pressable
                  key={sl.city}
                  onPress={() => setAt(i)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Photo ${i + 1} of ${n}: ${sl.place}`}
                  accessibilityState={{ selected: i === index }}
                  style={[styles.dot, i === index && styles.dotOn]}
                />
              ))}
            </View>
          ) : (
            <View />
          )}
          {current?.cover?.credit ? (
            <Pressable
              onPress={() => current.cover?.link && Linking.openURL(current.cover.link)}
              accessibilityRole="link"
              accessibilityLabel={`Photo: ${current.cover.credit}`}
              style={{ flexShrink: 1 }}>
              <ThemedText style={styles.credit} numberOfLines={1}>
                Photo: {current.cover.credit}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** The friendly heading over the form. */
export function AuthHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText {...heading(1)} style={styles.heading}>{title}</ThemedText>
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
  photoBanner: { height: 260 },
  bottomRow: { position: 'absolute', bottom: Spacing.four, left: Spacing.four, right: Spacing.four, gap: Spacing.two },
  bottomRowBanner: { bottom: Spacing.three, left: Spacing.three, right: Spacing.three, gap: Spacing.one },
  placeRow: { flexDirection: 'row' },
  placePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  placeText: { color: '#ffffff', fontSize: 13, lineHeight: 17, fontWeight: '600', flexShrink: 1 },
  // The text sits on a dark frosted card, so it reads the same over a bright sky or a dark lake.
  glass: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    top: Spacing.four,
    padding: Spacing.four,
    gap: Spacing.two,
    borderRadius: 16,
    backgroundColor: 'rgba(8,20,24,0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  glassBanner: { left: Spacing.three, right: Spacing.three, top: Spacing.three, padding: Spacing.three, gap: Spacing.one },
  glassFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotOn: { width: 20, backgroundColor: '#ffffff' },
  credit: { color: '#ffffff', opacity: 0.8, fontSize: 11, lineHeight: 14, textAlign: 'right' },
  kicker: { color: '#7FE3D3', fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1 },
  pitchTitle: { color: '#ffffff', fontSize: 28, lineHeight: 34, fontWeight: '800', maxWidth: 460 },
  pitchTitleBanner: { fontSize: 22, lineHeight: 27 },
  benefits: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.two, columnGap: Spacing.three, marginTop: Spacing.one },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, width: '47%' },
  benefitIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  benefitText: { color: '#ffffff', fontSize: 13, lineHeight: 17, flexShrink: 1 },
  heading: { fontSize: 30, lineHeight: 36, fontWeight: '800' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 20 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: Radius.control },
  input: { flex: 1, minHeight: 48, paddingHorizontal: Spacing.three, fontSize: 16 },
  reveal: { paddingHorizontal: Spacing.three, height: 48, justifyContent: 'center' },
  notice: { borderWidth: 1, borderRadius: Radius.control, padding: Spacing.three },
});
