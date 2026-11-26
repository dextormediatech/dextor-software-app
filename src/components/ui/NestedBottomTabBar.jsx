import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';

const C = {
  active: '#111625',
  inactive: '#94A3B8',
  bg: '#FFFFFF',
  border: '#EEF0F6',
  backBg: '#FBF2E3',
  backBorder: '#EAD5B8',
  backText: '#8C6734',
};

export default function NestedBottomTabBar({ state, descriptors, navigation }) {
  const fallbackNav = useNavigation();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8);
  const barHeight = 56 + bottomPadding;

  const translateY = useSharedValue(28);
  const opacity = useSharedValue(0);
  const backShiftX = useSharedValue(0);

  const animateIn = () => {
    backShiftX.value = 0;
    translateY.value = 24;
    opacity.value = 0;
    translateY.value = withSpring(0, { damping: 18, stiffness: 180 });
    opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) });
  };

  useEffect(() => {
    animateIn();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      animateIn();
    }, [])
  );

  const navigateHome = () => {
    router.navigate('/(tabs)');
  };

  const handleBackPress = () => {
    backShiftX.value = withSpring(-6, { damping: 14, stiffness: 260 });
    opacity.value = withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) });
    translateY.value = withTiming(
      36,
      { duration: 180, easing: Easing.in(Easing.quad) },
      (finished) => {
        'worklet';
        if (finished) {
          runOnJS(navigateHome)();
        }
      }
    );
  };

  const barAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const backArrowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: backShiftX.value }],
  }));

  return (
    <Animated.View
      style={[
        s.bar,
        { paddingBottom: bottomPadding, height: barHeight },
        barAnimStyle,
      ]}
    >
      {/* Back to Main Tabs */}
      <TouchableOpacity
        style={s.backBtn}
        onPress={handleBackPress}
        activeOpacity={0.75}
        accessibilityLabel="Back to main tabs"
      >
        <Animated.View style={[s.backPill, backArrowStyle]}>
          <ArrowLeft size={16} color={C.backText} strokeWidth={2.2} />
        </Animated.View>
        <Text style={s.backLabel}>Back</Text>
      </TouchableOpacity>

      <View style={s.divider} />

      {/* Nested Tab Items */}
      {state.routes
        .filter((route) => {
          const opts = descriptors[route.key]?.options;
          return route.name !== 'index' && opts?.href !== null;
        })
        .map((route) => {
          const index = state.routes.findIndex((r) => r.key === route.key);
          const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const isFocused = state.index === index;
        const color = isFocused ? C.active : C.inactive;
        const IconRenderer = options.tabBarIcon;

        const onPress = () => {
          const nav = navigation || descriptors[route.key]?.navigation || fallbackNav;
          const event = nav?.emit
            ? nav.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              })
            : { defaultPrevented: false };

          if (!isFocused && !event?.defaultPrevented) {
            if (nav?.navigate) {
              nav.navigate(route.name, route.params);
            }
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            style={s.tabItem}
            onPress={onPress}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
          >
            {IconRenderer ? IconRenderer({ focused: isFocused, color, size: 20 }) : null}
            <Text style={[s.tabLabel, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 8,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 6,
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 2,
  },
  backPill: {
    width: 28,
    height: 22,
    borderRadius: 8,
    backgroundColor: C.backBg,
    borderWidth: 1,
    borderColor: C.backBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10,
    color: C.backText,
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: C.border,
    marginRight: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
  },
});
