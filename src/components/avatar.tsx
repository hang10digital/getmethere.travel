import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { coverGradient } from '@/constants/theme';
import { initials } from '@/lib/profile';
import type { User } from '@/lib/types';

/** A round profile photo, or the person's initials on a colour gradient when they haven't added one. */
export function Avatar({ user, size = 40 }: { user: Pick<User, 'id' | 'name' | 'avatarUrl'>; size?: number }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.wrap, round]}>
      <LinearGradient colors={coverGradient(user.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fill}>
        <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials(user.name)}</Text>
      </LinearGradient>
      {user.avatarUrl ? (
        <Image source={{ uri: user.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#ffffff', fontWeight: '700', letterSpacing: 0.5 },
});
