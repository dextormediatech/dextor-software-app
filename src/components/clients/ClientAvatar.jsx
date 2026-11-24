import React from 'react';
import { Image, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AVATAR_PALETTES, C, getInitials } from '@/constants/appTheme';

export default function ClientAvatar({
  logo,
  name,
  index = 0,
  size = 46,
  radius = 14,
  fontSize = 16,
}) {
  const palette = AVATAR_PALETTES[index % AVATAR_PALETTES.length];
  const initials = getInitials(name, 'CL');

  if (logo) {
    return (
      <Image
        source={{ uri: logo }}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: C.inputBg,
          borderWidth: 1,
          borderColor: C.border,
        }}
        resizeMode="cover"
      />
    );
  }

  return (
    <LinearGradient
      colors={palette}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[s.avatarText, { fontSize }]}>{initials}</Text>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  avatarText: {
    fontFamily: 'Outfit-Bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
