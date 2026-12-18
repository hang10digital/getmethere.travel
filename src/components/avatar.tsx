import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { coverGradient } from '@/constants/theme';
import { avatarSource } from '@/lib/avatars';
import { ringOf, type Ring } from '@/lib/profile-style';
import { initials } from '@/lib/profile';
import type { User } from '@/lib/types';

/**
 * A round profile picture: the person's upload, the library picture they chose, or (when they have neither)
 * a travel illustration picked from their id. Their initials on a colour gradient show while it loads.
 */
export function Avatar({
  user,
  size = 40,
  ring: wanted,
}: {
  user: Pick<User, 'id' | 'name' | 'avatarUrl'> & {
    profileStyle?: User['profileStyle'];
  };
  size?: number;
  /** Show this ring instead of the person's own (the Customize page previews rings with it); null = none. */
  ring?: Ring | null;
}) {
  const ring = wanted === undefined ? ringOf(user.profileStyle) : wanted;
  if (ring && size >= 24) {
    // The earned ring sits inside the same size, so layouts don't shift: gradient band, thin white gap, picture.
    const band = Math.max(2, Math.round(size * 0.06));
    const gap = Math.max(1, Math.round(size * 0.025));
    const inner = size - 2 * (band + gap);
    return (
      <LinearGradient
        colors={ring.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            padding: gap,
            borderRadius: size / 2,
            backgroundColor: '#ffffff',
          }}
        >
          <Avatar user={user} size={inner} ring={null} />
        </View>
      </LinearGradient>
    );
  }
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.wrap, round]}>
      <LinearGradient colors={coverGradient(user.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fill}>
        <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials(user.name)}</Text>
      </LinearGradient>
      <Image
        source={avatarSource(user.avatarUrl, user.id)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        accessibilityLabel={user.name}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#ffffff', fontWeight: '700', letterSpacing: 0.5 },
});
