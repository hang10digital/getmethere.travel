import { StyleSheet, View } from 'react-native';

import { Image } from '@/components/image';
import { familyAvatar, type FamilyMember } from '@/lib/family';

/** A family member's round picture (a kid, grown-up or pet drawing). */
export function FamilyFace({ member, size = 28, ring }: { member: Pick<FamilyMember, 'id' | 'kind' | 'avatar' | 'name'>; size?: number; ring?: string }) {
  return (
    <View
      style={[
        styles.wrap,
        { width: size, height: size, borderRadius: size / 2 },
        ring ? { borderWidth: 2, borderColor: ring } : null,
      ]}>
      <Image source={familyAvatar(member)} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={member.name} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', backgroundColor: '#eef1f4' },
});
