import { Image } from '@/components/image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { profilePath } from '@/lib/profile';
import { canNativeShare, copyText, nativeShare, siteUrl } from '@/lib/share';
import type { User } from '@/lib/types';

import { LineIcon, type LineIconName } from './line-icon';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/** The picture a link to this profile shows on social media (api/profile-card.ts). */
export const profileCardUrl = (user: Pick<User, 'id' | 'username'>, format: 'og' | 'story' = 'og') =>
  siteUrl(`/api/profile-card?u=${encodeURIComponent(user.username || user.id)}${format === 'story' ? '&format=story' : ''}`);

/**
 * Quiet "Share profile" action that opens a sheet: the link (copy or send), the preview card it shows on
 * social media, and a tall image to post as an Instagram story. `own` adds nudges to pick a handle and
 * to make the profile public, since only public profiles show a preview card. `icon` shows a round share
 * icon instead of the words (the profile's action row).
 */
export function ShareProfile({ user, own, icon }: { user: User; own?: boolean; icon?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {icon ? (
        <RoundIcon name="share" label={own ? 'Share your profile' : `Share ${user.name.split(' ')[0]}’s profile`} onPress={() => setOpen(true)} />
      ) : (
        <Pressable onPress={() => setOpen(true)} hitSlop={8} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Share profile
          </ThemedText>
        </Pressable>
      )}
      {open ? <ShareSheet user={user} own={own} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/**
 * A round outlined icon button, as tall as a small button, for the profile's action row (share, view as
 * others see it). `href` opens that page. The label is its hover tip and screen-reader name.
 */
export function RoundIcon({ name, label, onPress, href }: { name: LineIconName; label: string; onPress?: () => void; href?: Href }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={href ? () => router.push(href) : onPress}
      accessibilityRole={href ? 'link' : 'button'}
      accessibilityLabel={label}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title={label}
      hitSlop={4}
      style={({ pressed }) => [styles.round, { borderColor: theme.textSecondary + '66' }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <LineIcon name={name} color={theme.text} size={17} />
    </Pressable>
  );
}

function ShareSheet({ user, own, onClose }: { user: User; own?: boolean; onClose: () => void }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  // Phones: a sheet up from the bottom that swipes down to close. Wider screens: a box in the middle.
  const phone = useWindowDimensions().width < 600;
  const swipe = useSwipeDown(onClose, phone);
  const [copied, setCopied] = useState(false);
  const [cardFailed, setCardFailed] = useState(false);
  const url = siteUrl(profilePath(user));
  const shortUrl = url.replace(/^https?:\/\//, '');
  const isPublic = !user.profileVisibility || user.profileVisibility === 'public';
  const first = user.name.split(' ')[0];

  const copy = async () => {
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  const saveStory = () => {
    const href = profileCardUrl(user, 'story');
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = href;
      a.download = `${user.username || 'getmethere'}-story.png`;
      a.target = '_blank';
      a.click();
    } else {
      router.push(href as never);
    }
  };
  const goSettings = () => {
    onClose();
    router.push('/settings/profile');
  };

  return (
    <Modal transparent animationType={phone ? 'slide' : 'fade'} onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, phone && styles.backdropPhone]} onPress={onClose}>
        <Pressable
          ref={swipe}
          style={[styles.sheet, phone && styles.sheetPhone, { backgroundColor: theme.background }, edge]}
          onPress={(e) => e.stopPropagation()}>
          {phone ? <SheetGrab onClose={onClose} /> : null}
          <ScrollView contentContainerStyle={{ gap: Spacing.three }}>
            <View style={styles.head}>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {own ? 'Share your profile' : `Share ${first}’s profile`}
              </ThemedText>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <ThemedText themeColor="textSecondary">✕</ThemedText>
              </Pressable>
            </View>

            {isPublic && !cardFailed ? (
              <Image
                source={{ uri: profileCardUrl(user) }}
                style={[styles.card, { backgroundColor: theme.backgroundElement }]}
                contentFit="cover"
                transition={200}
                onError={() => setCardFailed(true)}
                accessibilityLabel="The preview card your link shows"
              />
            ) : null}

            <View style={[styles.linkBox, { borderColor: theme.backgroundSelected }]}>
              <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                {shortUrl}
              </ThemedText>
              <Pressable onPress={copy} hitSlop={8} accessibilityRole="button">
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  {copied ? 'Copied ✓' : 'Copy'}
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.buttons}>
              {canNativeShare() ? (
                <Button
                  label="Share…"
                  onPress={() => nativeShare(`${user.name} on getmethere.travel`, own ? 'My trips and travel map:' : `${first}’s trips and travel map:`, url)}
                />
              ) : null}
              {isPublic ? <Button label="Save image for Instagram story" variant="secondary" onPress={saveStory} /> : null}
            </View>
            {isPublic ? (
              <ThemedText type="small" themeColor="textSecondary">
                Put the link in your Instagram bio, or post the story image and add a link sticker.
              </ThemedText>
            ) : null}

            {own && !user.username ? (
              <Nudge text="Pick a handle for a short link, like getmethere.travel/u/yourname." action="Pick a handle" onPress={goSettings} />
            ) : null}
            {own && !isPublic ? (
              <Nudge
                text={
                  user.profileVisibility === 'private'
                    ? 'Your profile is for travel friends only, so others will just see your name and picture.'
                    : 'Your profile is for signed-in travellers, so people without an account will be asked to sign in, and links won’t show a preview card.'
                }
                action="Make it public"
                onPress={goSettings}
              />
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Nudge({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.nudge, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" style={{ flex: 1 }}>
        {text}
      </ThemedText>
      <Pressable onPress={onPress} hitSlop={6}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {action}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  backdropPhone: { justifyContent: 'flex-end', padding: 0 },
  sheet: { width: '100%', maxWidth: 520, maxHeight: '90%', borderRadius: 20, padding: Spacing.four },
  sheetPhone: { maxWidth: undefined, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingTop: Spacing.two },
  round: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: { width: '100%', aspectRatio: 1200 / 630, borderRadius: 14 },
  linkBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: 12 },
});
