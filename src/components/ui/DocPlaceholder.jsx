import React from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { C } from '@/constants/appTheme';
import PageHeader from '@/components/ui/PageHeader';

export default function DocPlaceholder({ icon, title, description, badge = 'Documentation' }) {
  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <PageHeader navTitle="Docs" heading={title} subtitle={description} />

      <View style={s.body}>
        <Animated.View entering={FadeInDown.duration(350)} style={s.card}>
          <View style={s.iconCircle}>{icon}</View>
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
          <Text style={s.title}>{title}</Text>
          <Text style={s.desc}>{description}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 640,
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 26,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  badge: {
    backgroundColor: C.coralBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 10,
  },
  badgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.coralText,
  },
  title: {
    fontFamily: 'Outfit-Bold',
    fontSize: 20,
    color: C.text,
    textAlign: 'center',
  },
  desc: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.textSub,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 320,
  },
});
