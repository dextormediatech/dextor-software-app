import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { C } from '@/constants/appTheme';

export default function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  actionIcon,
  onAction,
  actionVariant = 'secondary', // 'primary' | 'secondary'
}) {
  const isPrimary = actionVariant === 'primary';

  return (
    <Animated.View entering={FadeIn.duration(380)} style={s.empty}>
      {icon ? <View style={s.emptyIconWrap}>{icon}</View> : null}
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{message}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={isPrimary ? s.primaryBtn : s.secondaryBtn}
          onPress={onAction}
          activeOpacity={0.85}
        >
          {actionIcon || null}
          <Text style={isPrimary ? s.primaryBtnText : s.secondaryBtnText}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 28,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 17,
    color: C.text,
  },
  emptyText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  secondaryBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  secondaryBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.caramelText,
  },
  primaryBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 22,
    backgroundColor: C.caramel,
  },
  primaryBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});
